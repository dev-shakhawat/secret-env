import fs from "fs";
import path from "path";

function createSecretEnvExample(envPath) {
  const examplePath = envPath + ".example";

  if (!fs.existsSync(examplePath)) {
    let dummy = "";
    if (fs.existsSync(envPath)) {
      const envData = fs.readFileSync(envPath, "utf8").split("\n");
      dummy = envData
        .filter(line => line.includes("="))
        .map(line => {
          const [key] = line.split("=");
          return `${key}=your_${key}`;
        })
        .join("\n");
    } else {
      dummy = `PORT=your_PORT
DB_USER=your_DB_USER
DB_PASS=your_DB_PASS
SECRET_KEY=your_SECRET_KEY`;
    }

    fs.writeFileSync(examplePath, dummy);
    console.log("Created dummy file:", examplePath);
  }
}

function ensureGitIgnore(envPath) {
  const gitignorePath = path.join(process.cwd(), ".gitignore");
  const envFileName = path.basename(envPath);
  const ignoreEntry = `\n${envFileName}\n`;

  if (fs.existsSync(gitignorePath)) {
    const content = fs.readFileSync(gitignorePath, "utf8");
    if (!content.includes(envFileName)) {
      fs.appendFileSync(gitignorePath, ignoreEntry);
      console.log(`Added '${envFileName}' to .gitignore`);
    }
  } else {
    fs.writeFileSync(gitignorePath, ignoreEntry.trim());
    console.log("Created .gitignore and added:", envFileName);
  }
}

function loadEnv(envPath) {
  const envObj = {};
  const envData = fs.readFileSync(envPath, "utf8").split("\n");
  envData.forEach((line) => {
    const [key, value] = line.split("=");
    if (key && value) envObj[key.trim()] = value.trim();
  });
  return envObj;
}

export function config(envPath = ".env.secret") {
  try {
    const fullPath = path.resolve(envPath);

    if (!fs.existsSync(fullPath)) {
      console.warn(`${envPath} file not found, creating example...`);
      createSecretEnvExample(envPath);
      ensureGitIgnore(envPath);
      globalThis.secretenv = {}; // ES module এ globalThis ব্যবহার করা হয়
      return globalThis.secretenv;
    }

    const envObj = loadEnv(fullPath);
    ensureGitIgnore(fullPath);
    createSecretEnvExample(fullPath);

    // Global object create
    globalThis.secretenv = Object.freeze(envObj);

    console.log(`Secret environment loaded globally from '${envPath}'`);
    return globalThis.secretenv;
  } catch (err) {
    console.error("Error loading secret-env:", err.message);
    globalThis.secretenv = {};
    return globalThis.secretenv;
  }
}
