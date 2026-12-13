import {shape,separate} from "./core.mjs";
if(shape==="tower"){
 await import("./tower.mjs");
}else{
 const m=separate("module",-18),p=separate("interface",28);
 const name=["case","gpu","psu","fan","cooler","cable"].includes(shape)?"cooling":
  ["board","cpu","ssd","ram","hdd"].includes(shape)?"silicon":"peripherals";
 const build=await import("./"+name+".mjs");
 build[shape.replace("pc-","")](m,p);
}
