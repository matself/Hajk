import * as express from "express";
import controller from "./controller.js";
import restrictAdmin from "../../middlewares/restrict.admin.js";

export default express
  .Router()
  .get("/load/:name", controller.getByName)
  .get("/load/:folder/:name", controller.getByName)
  .use(restrictAdmin) // All routes that follow are admin-only!
  // Unpublished changes, never shown to readers
  .get("/draft/:name", controller.getDraft)
  .get("/draft/:folder/:name", controller.getDraft)
  .put("/draft/:name", controller.saveDraft)
  .put("/draft/:folder/:name", controller.saveDraft)
  .delete("/draft/:name", controller.deleteDraft)
  .delete("/draft/:folder/:name", controller.deleteDraft)
  .post("/create", controller.create)
  .put("/create", controller.create)
  .post("/createfolder", controller.createFolder)
  .get("/folderlist", controller.folderlist)
  .delete("/delete/:name", controller.deleteByName)
  .delete("/delete/:folder/:name", controller.deleteByName)
  .get("/list", controller.list)
  .get("/list/:folder", controller.list)
  .post("/save/:name", controller.saveByName) // FIXME: Remove POST
  .put("/save/:name", controller.saveByName) // PUT is correct here, as this operation is idempotent
  .post("/save/:folder/:name", controller.saveByName) // FIXME: Remove POST
  .put("/save/:folder/:name", controller.saveByName); // PUT is correct here, as this operation is idempotent
