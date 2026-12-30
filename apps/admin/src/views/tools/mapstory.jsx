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
  folder: "",
  document: "",
  visibleAtStart: false,
  visibleForGroups: [],
  folderList: [],
  documentList: [],
  documents: {},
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
        folder: tool.options.folder || "",
        document: tool.options.document || "",
        visibleAtStart: tool.options.visibleAtStart === true,
        visibleForGroups: tool.options.visibleForGroups || [],
      });
    }
    this.props.model.getDocumentList(
      this.props.model.get("config").url_folder_list,
      (folderList) => this.setState({ folderList })
    );
    this.fetchDocuments(tool?.options.folder);
    this.fetchLayerNames();
  }

  // Every document is read, to know which map it belongs to.
  fetchDocuments(folder) {
    const url = this.props.model.get("config").url_document_list;
    const path = folder ? `/${encodeURIComponent(folder)}` : "";
    const load = url.replace(/list$/, "load") + path;
    // Ignores answers for a folder that is no longer chosen.
    const request = (this.request = (this.request || 0) + 1);
    this.setState({ documentList: [], documents: {} });
    this.props.model.getDocumentList(url + path, (documentList) => {
      if (request !== this.request) return;
      this.setState({ documentList });
      documentList.forEach((name) =>
        this.props.model.getDocumentList(
          `${load}/${encodeURIComponent(name)}`,
          (doc) => {
            if (request !== this.request) return;
            this.setState((state) => ({
              documents: { ...state.documents, [name]: doc },
            }));
          }
        )
      );
    });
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

  // Only documents that belong to the map being edited.
  documentsForMap() {
    const current = mapName(this.props.model.get("mapFile"));
    return this.state.documentList.filter(
      (name) => mapName(this.state.documents[name]?.map) === current
    );
  }

  renderWarnings() {
    const doc = this.state.documents[this.state.document];
    if (!doc) return null;
    const current = mapName(this.props.model.get("mapFile"));
    const missing = missingLayers(
      doc.chapters,
      layerIdsInMap(this.props.model.get("toolConfig"))
    );
    const otherMap = mapName(doc.map) !== current;
    if (!otherMap && missing.length === 0) return null;
    return (
      <div className="alert alert-warning" role="alert">
        {otherMap && <p>Dokumentet tillhör kartan {doc.map || "(ingen)"}.</p>}
        {missing.length > 0 && (
          <div>
            <p>Kartlänkar pekar på lager som saknas i den här kartan:</p>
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
            folderList: this.state.folderList,
            documentList: this.state.documentList,
            documents: this.state.documents,
            layerNames: this.state.layerNames,
          });
        },
      });
      return;
    }

    // Keep options that this form has no field for.
    const options = {
      ...(existing && existing.options),
      target: "toolbar",
      title: this.state.title,
      folder: this.state.folder,
      document: this.state.document,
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
            <label htmlFor="folder">Mapp</label>
            <select
              id="folder"
              name="folder"
              className="control-fixed-width"
              onChange={(e) => {
                const folder = e.target.value;
                this.setState({ folder, document: "" });
                this.fetchDocuments(folder);
              }}
              value={this.state.folder}
            >
              <option value="">(ingen mapp)</option>
              {this.renderOptions(this.state.folderList, this.state.folder)}
            </select>
          </div>
          <div>
            <label htmlFor="document">
              Dokument{" "}
              <i
                className="fa fa-question-circle"
                data-toggle="tooltip"
                title="Dokumentet som kartans läsare ser. Listan visar dokument som tillhör den här kartan."
              />
            </label>
            <select
              id="document"
              name="document"
              className="control-fixed-width"
              onChange={(e) => this.handleInputChange(e)}
              value={this.state.document}
            >
              <option value="">(inget dokument)</option>
              {this.renderOptions(this.documentsForMap(), this.state.document)}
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
