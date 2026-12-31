import React from "react";
import { Component } from "react";
import Anchor from "./tools/anchor.jsx";
import Buffer from "./tools/buffer.jsx";
import Bookmarks from "./tools/bookmarks.jsx";
import Coordinates from "./tools/coordinates.jsx";
// import Draw from "./tools/draw.jsx";
import LayerComparer from "./tools/layercomparer.jsx";
import Sketch from "./tools/sketch.jsx";
import Edit from "./tools/edit.jsx";
// import Export from "./tools/export.jsx";
import FmeServer from "./tools/fmeServer.jsx";
import Print from "./tools/print.jsx";
import Infoclick from "./tools/infoclick.jsx";
import InfoDialog from "./tools/infodialog.jsx";
import Information from "./tools/information.jsx";
// import Informative from "./tools/informative.jsx";
import Location from "./tools/location.jsx";
import Mapillary from "./tools/mapillary.jsx";
import MapStory from "./tools/mapstory.jsx";
import Search from "./tools/search.jsx";
import StreetView from "./tools/streetview.jsx";
import Preset from "./tools/preset.jsx";
// import Measure from "./tools/measure.jsx";
import Measurer from "./tools/measurer.jsx";
import Routing from "./tools/routing.jsx";
import Collector from "./tools/collector.jsx";
import MailForm from "./tools/mailform.jsx";
import Dummy from "./tools/dummy.jsx";
import AddressSearch from "./tools/addresssearch.jsx";
import OsmSearch from "./tools/osmsearch.jsx";
import PlanChecker from "./tools/planchecker.jsx";
import MenuEditor from "./tools/MenuEditor/menuEditor.jsx";
import TimeSlider from "./tools/timeslider.jsx";
// import GeosuiteExport from "./tools/geosuiteExport.jsx";
import ExternalLinks from "./tools/externalLink.jsx";

var defaultState = {
  activeTool: "",
};

class ToolOptions extends Component {
  /**
   *
   */
  constructor() {
    super();
    this.state = defaultState;
  }

  componentDidMount() {
    this.props.model.on(
      "change:urlMapConfig",
      this.onUrlMapConfigChanged.bind(this)
    );
  }

  componentWillUnmount() {
    this.props.model.off(
      "change:urlMapConfig",
      this.onUrlMapConfigChanged.bind(this)
    );
  }

  onUrlMapConfigChanged() {
    const t = this.state.activeTool;
    this.setState({
      activeTool: "",
    });
    setTimeout(() => {
      this.setState({
        activeTool: t,
      });
    }, 20);
  }

  getActiveTool(tool) {
    switch (tool) {
      case "anchor":
        return <Anchor parent={this} model={this.props.model} />;
      case "buffer":
        return <Buffer parent={this} model={this.props.model} />;
      case "bookmarks":
        return <Bookmarks parent={this} model={this.props.model} />;
      case "coordinates":
        return <Coordinates parent={this} model={this.props.model} />;
      // case "draw":
      //   return <Draw parent={this} model={this.props.model} />;
      case "layercomparer":
        return <LayerComparer parent={this} model={this.props.model} />;
      case "sketch":
        return <Sketch parent={this} model={this.props.model} />;
      case "edit":
        return <Edit parent={this} model={this.props.model} />;
      // case "export":
      //   return <Export parent={this} model={this.props.model} />;
      case "fmeserver":
        return <FmeServer parent={this} model={this.props.model} />;
      case "print":
        return <Print parent={this} model={this.props.model} />;
      case "infoclick":
        return <Infoclick parent={this} model={this.props.model} />;
      case "infodialog":
        return <InfoDialog parent={this} model={this.props.model} />;
      case "information":
        return <Information parent={this} model={this.props.model} />;
      // case "informative":
      //   return <Informative parent={this} model={this.props.model} />;
      case "dummy":
        return <Dummy parent={this} model={this.props.model} />;
      case "addresssearch":
        return <AddressSearch parent={this} model={this.props.model} />;
      case "osmsearch":
        return <OsmSearch parent={this} model={this.props.model} />;
      case "planchecker":
        return <PlanChecker parent={this} model={this.props.model} />;
      case "location":
        return <Location parent={this} model={this.props.model} />;
      case "mapillary":
        return <Mapillary parent={this} model={this.props.model} />;
      case "mapstory":
        return <MapStory parent={this} model={this.props.model} />;
      case "search":
        return <Search parent={this} model={this.props.model} />;
      case "streetview":
        return <StreetView parent={this} model={this.props.model} />;
      case "preset":
        return <Preset parent={this} model={this.props.model} />;
      case "externalLinks":
        return <ExternalLinks parent={this} model={this.props.model} />;
      // case "measure":
      //   return <Measure parent={this} model={this.props.model} />;
      case "measurer":
        return <Measurer parent={this} model={this.props.model} />;
      case "routing":
        return <Routing parent={this} model={this.props.model} />;
      case "collector":
        return <Collector parent={this} model={this.props.model} />;
      case "mailform":
        return <MailForm parent={this} model={this.props.model} />;
      case "timeslider":
        return <TimeSlider parent={this} model={this.props.model} />;
      case "documenthandler":
        return <MenuEditor parent={this} model={this.props.model} />;
      // case "geosuiteexport":
      //   return <GeosuiteExport parent={this} model={this.props.model} />;
      default:
        return null;
    }
  }

  toggleTool(tool) {
    this.setState({
      activeTool: tool,
    });
  }

  getIndexForTool(tool) {
    var found = false;
    if (Array.isArray(this.props.model.get("toolConfig"))) {
      found = this.props.model.get("toolConfig").filter((t) => t.type === tool);
    }

    if (found[0]) {
      return found[0].index;
    } else {
      return -1;
    }
  }

  getClassNamesForActive(tool) {
    var found = false;
    if (Array.isArray(this.props.model.get("toolConfig"))) {
      found =
        this.props.model.get("toolConfig").filter((t) => t.type === tool)
          .length > 0;
    }
    return found ? "fa fa-check-square-o" : "fa fa-square-o";
  }

  getClassNamesForSelected(tool) {
    return this.state.activeTool === tool
      ? "layer-item selected"
      : "layer-item";
  }

  render() {
    var toolTypes = {
      addresssearch: "Adressök",
      bookmarks: "Platser",
      buffer: "Buffra",
      anchor: "Dela",
      documenthandler: "Dokumenthanterare",
      dummy: "Dummy (testplugin)",
      mapstory: "Kartberättelse",
      externalLinks: "Externa kartlänkar",
      fmeserver: "FME-server",
      streetview: "Google Street View",
      infoclick: "Infoklick",
      infodialog: "Informationsdialoger",
      layercomparer: "Lagerjämförare",
      mapillary: "Mapillary gatuvy",
      measurer: "Mät",
      routing: "Navigation",
      information: "Om kartan",
      osmsearch: "OSM-sökning",
      planchecker: "Detaljplan",
      location: "Positionera",
      edit: "Redigera",
      sketch: "Rita",
      preset: "Genvägar",
      search: "Sök",
      timeslider: "Tidslinje",
      collector: "Tyck till",
      mailform: "Tyck till (e-post)",
      print: "Utskrift",
      coordinates: "Visa koordinat",
      // draw: "Rita och mäta",
      // export: "Utskrift",
      // informative: "Dokumenthanterare",
      // measure: "Mät",
      // geosuiteexport: "GeoSuite export",
    };

    // Tools this build should not offer at all. Driven by config.json rather
    // than by commenting out imports and switch cases, so the tools remain in
    // the source for reference and the list can be changed without a rebuild.
    // Note that hiding a tool does not disable it in map configs that already
    // use it - such a tool keeps working in the client but can no longer be
    // switched off from here, so clear it from the maps first.
    const adminConfig = this.props.model.get("config") || {};
    const hiddenTools = Array.isArray(adminConfig.hiddenTools)
      ? adminConfig.hiddenTools
      : [];

    return (
      <div>
        <aside>
          <ul className="config-layer-list">
            {Object.keys(toolTypes)
              .filter((key) => hiddenTools.indexOf(key) === -1)
              .sort((a, b) =>
                this.getIndexForTool(a) === this.getIndexForTool(b)
                  ? 0
                  : this.getIndexForTool(a) > this.getIndexForTool(b)
                  ? 1
                  : -1
              )
              .map((key, i) => {
                var index = this.getIndexForTool(key);
                return (
                  <li
                    key={i}
                    className={this.getClassNamesForSelected(key)}
                    onClick={() => this.toggleTool(key)}
                  >
                    <span className={this.getClassNamesForActive(key)} />
                    &nbsp;
                    <span>
                      {toolTypes[key]} ({index})
                    </span>
                  </li>
                );
              })}
          </ul>
        </aside>
        <article>
          <fieldset className="tree-view">
            <legend>Verktygsinställningar</legend>
            <div>{this.getActiveTool(this.state.activeTool)}</div>
          </fieldset>
        </article>
      </div>
    );
  }
}

export default ToolOptions;
