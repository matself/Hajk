import React from "react";
import { Component } from "react";
import Button from "@material-ui/core/Button";
import SaveIcon from "@material-ui/icons/SaveSharp";
import { withStyles } from "@material-ui/core/styles";
import { blue } from "@material-ui/core/colors";
import { layerIdsInMap, mapName, missingLayers } from "./mapstoryChecks";

const ColorButtonBlue = withStyles((theme) => ({
  root: {
    color: theme.palette.getContrastText(blue[500]),
    backgroundColor: blue[500],
    "&:hover": {
      backgroundColor: blue[700],
    },
  },
}))(Button);

var defaultState = {
  active: false,
  index: 0,
  title: "",
  story: "",
  visibleAtStart: false,
  visibleForGroups: [],
  stories: [],
  chapters: null,
  layerNames: {},
};

class ToolOptions extends Component {
  constructor() {
    super();
    this.state = defaultState;
    this.type = "mapstory";
  }

  componentDidMount() {
    var tool = this.getTool();
    if (tool) {
      this.setState({
        active: true,
        index: tool.index,
        title: tool.options.title || "",
        story: tool.options.story || "",
        visibleAtStart: tool.options.visibleAtStart === true,
        visibleForGroups: tool.options.visibleForGroups || [],
      });
    }
    this.props.model.getDocumentList(
      `${this.props.model.get("config").url_stories}/list`,
      (stories) => this.setState({ stories })
    );
    this.fetchStory(tool?.options.story);
    this.fetchLayerNames();
  }

  fetchStory(name) {
    // Ignores the answer for a story that is no longer chosen.
    const request = (this.request = (this.request || 0) + 1);
    this.setState({ chapters: null });
    if (!name) return;
    this.props.model.getDocumentList(
      `${this.props.model.get("config").url_stories}/load/${encodeURIComponent(
        name
      )}`,
      (story) => {
        if (request === this.request)
          this.setState({ chapters: story.chapters });
      }
    );
  }

  fetchLayerNames() {
    this.props.model.getDocumentList(
      this.props.model.get("config").url_layers,
      (store) => {
        const layerNames = {};
        Object.values(store)
          .filter(Array.isArray)
          .flat()
          .forEach((layer) => (layerNames[layer.id] = layer.caption));
        this.setState({ layerNames });
      }
    );
  }

  // Only stories written for the map being edited.
  storiesForMap() {
    const current = mapName(this.props.model.get("mapFile"));
    return this.state.stories
      .filter((story) => story.map === current)
      .map((story) => story.name);
  }

  renderWarnings() {
    const { story, stories, chapters } = this.state;
    const current = mapName(this.props.model.get("mapFile"));
    const saved = stories.find((s) => s.name === story);
    const otherMap = saved && saved.map !== current;
    const missing = missingLayers(
      chapters,
      layerIdsInMap(this.props.model.get("toolConfig"))
    );
    if (!otherMap && missing.length === 0) return null;
    return (
      <div className="alert alert-warning" role="alert">
        {otherMap && (
          <p>Berättelsen hör till kartan {saved.map} och visas inte här.</p>
        )}
        {missing.length > 0 && (
          <div>
            <p>Vyer pekar på lager som saknas i den här kartan:</p>
            <ul>
              {missing.map(({ chapter, id }) => (
                <li key={`${chapter}|${id}`}>
                  {chapter}: {this.state.layerNames[id] || "okänt lager"} ({id})
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    );
  }

  handleInputChange(event) {
    const { name, type, checked, value } = event.target;
    this.setState({ [name]: type === "checkbox" ? checked : value });
  }

  getTool() {
    return this.props.model
      .get("toolConfig")
      .find((tool) => tool.type === this.type);
  }

  update() {
    this.props.model.updateToolConfig(
      this.props.model.get("toolConfig"),
      (success) => {
        this.props.parent.props.parent.setState({
          alert: true,
          alertMessage: success
            ? "Uppdateringen lyckades"
            : "Uppdateringen misslyckades",
        });
      }
    );
  }

  remove() {
    this.props.model.set({
      toolConfig: this.props.model
        .get("toolConfig")
        .filter((tool) => tool.type !== this.type),
    });
    this.update();
  }

  save() {
    const existing = this.getTool();

    if (!this.state.active) {
      if (!existing) return;
      this.props.parent.props.parent.setState({
        alert: true,
        confirm: true,
        alertMessage:
          "Verktyget kommer att tas bort. Nuvarande inställningar kommer att gå förlorade. Vill du fortsätta?",
        confirmAction: () => {
          this.remove();
          this.setState({
            ...defaultState,
            stories: this.state.stories,
            layerNames: this.state.layerNames,
          });
        },
      });
      return;
    }

    const options = {
      target: "toolbar",
      title: this.state.title,
      story: this.state.story,
      visibleAtStart: this.state.visibleAtStart,
      visibleForGroups: this.state.visibleForGroups
        .map((group) => group.trim())
        .filter(Boolean),
    };
    const index = Number(this.state.index);

    if (existing) {
      existing.options = options;
      existing.index = index;
    } else {
      this.props.model
        .get("toolConfig")
        .push({ type: this.type, index, options });
    }
    this.update();
  }

  // A saved value stays selectable even if it is missing from the list.
  renderOptions(list, selected) {
    const names =
      selected && !list.includes(selected) ? [selected, ...list] : list;
    return names.map((name) => (
      <option key={name} value={name}>
        {name}
      </option>
    ));
  }

  renderVisibleForGroups() {
    if (!this.props.parent.props.parent.state.authActive) return null;
    return (
      <div>
        <label htmlFor="visibleForGroups">Tillträde</label>
        <input
          id="visibleForGroups"
          type="text"
          value={this.state.visibleForGroups}
          onChange={(e) =>
            this.setState({
              visibleForGroups: e.target.value ? e.target.value.split(",") : [],
            })
          }
        />
      </div>
    );
  }

  render() {
    return (
      <div>
        <form>
          <p>
            <ColorButtonBlue
              variant="contained"
              className="btn"
              onClick={(e) => {
                e.preventDefault();
                this.save();
              }}
              startIcon={<SaveIcon />}
            >
              Spara
            </ColorButtonBlue>
          </p>
          <div>
            <input
              id="active"
              name="active"
              type="checkbox"
              onChange={(e) => this.handleInputChange(e)}
              checked={this.state.active}
            />
            &nbsp;
            <label htmlFor="active">Aktiverad</label>
          </div>
          <div className="separator">Inställningar</div>
          <div>
            <label htmlFor="index">Sorteringsordning</label>
            <input
              id="index"
              name="index"
              type="number"
              min="0"
              className="control-fixed-width"
              onChange={(e) => this.handleInputChange(e)}
              value={this.state.index}
            />
          </div>
          <div>
            <label htmlFor="title">
              Rubrik{" "}
              <i
                className="fa fa-question-circle"
                data-toggle="tooltip"
                title="Namnet i menyn och överst i panelen. Lämnas fältet tomt används Kartberättelse."
              />
            </label>
            <input
              id="title"
              name="title"
              type="text"
              className="control-fixed-width"
              onChange={(e) => this.handleInputChange(e)}
              value={this.state.title}
            />
          </div>
          <div>
            <label htmlFor="story">
              Berättelse{" "}
              <i
                className="fa fa-question-circle"
                data-toggle="tooltip"
                title="Berättelsen som kartans läsare ser. Listan visar dem som hör till den här kartan. Nya skapas i kartan."
              />
            </label>
            <select
              id="story"
              name="story"
              className="control-fixed-width"
              onChange={(e) => {
                this.handleInputChange(e);
                this.fetchStory(e.target.value);
              }}
              value={this.state.story}
            >
              <option value="">(ingen)</option>
              {this.renderOptions(this.storiesForMap(), this.state.story)}
            </select>
          </div>
          {this.renderWarnings()}
          <div>
            <input
              id="visibleAtStart"
              name="visibleAtStart"
              type="checkbox"
              onChange={(e) => this.handleInputChange(e)}
              checked={this.state.visibleAtStart}
            />
            &nbsp;
            <label htmlFor="visibleAtStart">Synlig vid start</label>
          </div>
          {this.renderVisibleForGroups()}
        </form>
      </div>
    );
  }
}

export default ToolOptions;
