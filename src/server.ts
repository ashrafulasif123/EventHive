import app from "./app";
import { initDB } from "./config/db";

import config from "./config/env";

const main = () => {
  initDB();
  app.listen(config.port, () => {
    console.log(`Server is successfully running on port ${config.port}`);
  });
};
main();
