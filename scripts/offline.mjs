// Package Expo's single web entry for local use without a development server.
import fs from "node:fs";
import path from "node:path";
const dir = path.resolve("dist");
const html = fs.readFileSync(path.join(dir, "index.html"), "utf8");
let entries = 0;
const standalone = html.replace(
  /src="\/(\_expo\/static\/js\/web\/[\w.-]+\.js)"/g,
  (_, file) => {
    entries++;
    return (
      'src="data:text/javascript;base64,' +
      fs.readFileSync(path.join(dir, file), "base64") +
      '"'
    );
  },
);
if (entries !== 1) throw Error("Expected one Expo web entry");
fs.writeFileSync(path.join(dir, "Dewstep.html"), standalone);
console.log("Open dist/Dewstep.html in a browser.");
