// Makes the host's passcode the first time (host-passcode.txt) and shows it. Change that file to anything you like.
const fs=require("fs"),path=require("path"),f=path.join(__dirname,"host-passcode.txt");
if(!fs.existsSync(f))fs.writeFileSync(f,require("crypto").randomInt(100000,1000000)+"\n",{mode:0o600});
console.log("\n  Your host passcode is "+fs.readFileSync(f,"utf8").trim()+"  (saved in host-passcode.txt)\n");
