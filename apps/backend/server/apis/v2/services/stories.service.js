import fs from "fs";
import path from "path";
import { randomBytes } from "crypto";
import log4js from "log4js";

const logger = log4js.getLogger("service.stories.v2");

// MapStory's stories and their unpublished drafts, one file each.
const directory = (kind) => path.join(process.cwd(), "App_Data", kind);

// The names become file names, so nothing that could leave the directory.
const fileFor = (kind, name) => {
  if (!/^[A-Za-z0-9_-]+$/.test(name)) throw new Error("Invalid story name");
  return path.join(directory(kind), `${name}.json`);
};

const read = async (kind, name) =>
  JSON.parse(await fs.promises.readFile(fileFor(kind, name), "utf-8"));

const write = async (kind, name, content, flag = "w") => {
  const file = fileFor(kind, name);
  await fs.promises.mkdir(path.dirname(file), { recursive: true });
  await fs.promises.writeFile(file, JSON.stringify(content, null, 2), { flag });
};

// The same folder that server.js serves as /Upload.
const uploadDir = () => {
  const custom = process.env.INFORMATIVE_CUSTOM_UPLOAD_DIR_ABSOLUTE_PATH || "";
  return path.isAbsolute(custom)
    ? custom
    : path.join(process.cwd(), "App_Data", "Upload");
};

const failed = (what, error) => {
  logger.error(`${what}: ${error.message}`);
  return { error };
};

class StoriesService {
  /** Every story with the map it belongs to. */
  async list() {
    try {
      let entries = [];
      try {
        entries = await fs.promises.readdir(directory("stories"));
      } catch (error) {
        if (error.code !== "ENOENT") throw error;
      }
      const stories = [];
      for (const entry of entries.filter((e) => e.endsWith(".json"))) {
        const name = entry.slice(0, -5);
        try {
          stories.push({ name, map: (await read("stories", name)).map });
        } catch (error) {
          // One broken file must not hide the others.
          logger.warn(`Skipping story "${name}": ${error.message}`);
        }
      }
      return stories;
    } catch (error) {
      return failed("Error listing stories", error);
    }
  }

  async load(name) {
    try {
      return await read("stories", name);
    } catch (error) {
      return failed(`Error reading story "${name}"`, error);
    }
  }

  async create(name, map) {
    try {
      // "wx" fails instead of overwriting an existing story.
      await write("stories", name, { map, chapters: [] }, "wx");
      return {};
    } catch (error) {
      return failed(`Error creating story "${name}"`, error);
    }
  }

  async save(name, story) {
    try {
      await write("stories", name, story);
      return {};
    } catch (error) {
      return failed(`Error saving story "${name}"`, error);
    }
  }

  /** Saves a JPEG and returns its path below the upload folder. */
  async saveImage(name, data) {
    try {
      // Also throws for names that are not safe as folder names.
      fileFor("stories", name);
      const file = `stories/${name}/${randomBytes(8).toString("hex")}.jpg`;
      const target = path.join(uploadDir(), file);
      await fs.promises.mkdir(path.dirname(target), { recursive: true });
      await fs.promises.writeFile(target, data, { flag: "wx" });
      return { file };
    } catch (error) {
      return failed(`Error saving an image for "${name}"`, error);
    }
  }

  async getDraft(name) {
    try {
      return { draft: await read("story-drafts", name) };
    } catch (error) {
      if (error.code === "ENOENT") return { draft: null };
      return failed(`Error reading draft of "${name}"`, error);
    }
  }

  async saveDraft(name, draft) {
    try {
      await write("story-drafts", name, draft);
      return {};
    } catch (error) {
      return failed(`Error saving draft of "${name}"`, error);
    }
  }

  async deleteDraft(name) {
    try {
      await fs.promises.rm(fileFor("story-drafts", name), { force: true });
      return {};
    } catch (error) {
      return failed(`Error deleting draft of "${name}"`, error);
    }
  }
}

export default new StoriesService();
