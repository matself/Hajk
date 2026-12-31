import StoriesService from "../../services/stories.service.js";
import log4js from "log4js";

// Admin events are saved in a separate log file.
const ael = log4js.getLogger("adminEvent.v2");

const send = (res, result, status = 500) => {
  if (result.error) res.status(status).send(result.error.message);
  else res.json(result);
};

export class Controller {
  list(req, res) {
    StoriesService.list().then((r) => send(res, r));
  }

  load(req, res) {
    StoriesService.load(req.params.name).then((r) => {
      if (r.error) res.status(404).send(req.params.name);
      else res.json(r);
    });
  }

  create(req, res) {
    const { name, map } = req.body;
    StoriesService.create(name, map).then((r) => {
      if (!r.error) ael.info(`created story ${name} for map ${map}`);
      send(res, r, r.error?.code === "EEXIST" ? 409 : 500);
    });
  }

  save(req, res) {
    const { name } = req.params;
    StoriesService.save(name, req.body).then((r) => {
      if (!r.error) ael.info(`saved story ${name}`);
      send(res, r);
    });
  }

  saveImage(req, res) {
    const { name } = req.params;
    const data = req.body;
    // Only JPEG, judged by the content rather than by what the sender says.
    if (!Buffer.isBuffer(data) || data.readUIntBE(0, 3) !== 0xffd8ff) {
      return res.status(415).send("Not a JPEG image");
    }
    StoriesService.saveImage(name, data).then((r) => {
      if (!r.error) ael.info(`added image ${r.file}`);
      send(res, r);
    });
  }

  getDraft(req, res) {
    StoriesService.getDraft(req.params.name).then((r) => send(res, r));
  }

  saveDraft(req, res) {
    const { name } = req.params;
    StoriesService.saveDraft(name, req.body).then((r) => {
      if (!r.error) ael.info(`saved draft of story ${name}`);
      send(res, r);
    });
  }

  deleteDraft(req, res) {
    StoriesService.deleteDraft(req.params.name).then((r) => send(res, r));
  }
}

export default new Controller();
