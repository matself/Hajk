import * as express from "express";
import controller from "./controller.js";
import restrictAdmin from "../../middlewares/restrict.admin.js";

export default express
  .Router()
  .get("/load/:name", controller.load)
  .use(restrictAdmin) // All routes that follow are admin-only!
  .get("/list", controller.list)
  .post("/create", controller.create)
  .put("/save/:name", controller.save)
  .post(
    "/image/:name",
    express.raw({ type: "image/jpeg", limit: "8mb" }),
    controller.saveImage
  )
  // Unpublished changes, never shown to readers
  .get("/draft/:name", controller.getDraft)
  .put("/draft/:name", controller.saveDraft)
  .delete("/draft/:name", controller.deleteDraft);
