const { exec } = require("child_process");

const FILE_PASSWORD = "shai"; 

function runCommand(command, password) {
  return new Promise((resolve, reject) => {
    if (password !== FILE_PASSWORD) return reject("Invalid Password!");
    if (!command) return reject("No command provided!");

    exec(command, (error, stdout, stderr) => {
      if (error) return reject(error.message);
      resolve(stdout || stderr);
    });
  });
}

module.exports = { runCommand };