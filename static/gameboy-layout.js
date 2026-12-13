// Millimetres in front-view coordinates. Shared by the GLB and the interactive PCB drawing.
export function gameBoyLayout(code){
 const agb=code==="agb";
 const region=agb?[[-67,-10],[-67,14],[-55,26],[-39,26],[-39,34],[39,34],[39,26],[55,26],[67,14],[67,-10],[58,-17],[42,-31],[25,-35],[-26,-35],[-45,-30],[-60,-20]]:
 [[-35,55],[35,55],[35,-52],[16,-56],[6,-54],[-29,-54],[-35,-50]];
 const groups=agb?[["soc",36.8,.7,15,15],["ram",-35,-4,9,14],["pmic",-51,11,6.5,7]]:
 [["soc",18,11,15,15],["ram",-17,11,10,14],["pmic",25,-17,8,7]];
 const cy=agb?9:30,ly=agb?30:49,link=agb?[26,34]:[-34,33],jack=agb?[-6,-34]:[-4,-55];
 const speakerAt=agb?[50,-17]:[23,-47];
 const speaker=agb?[speakerAt[0]-1,speakerAt[1]-2]:speakerAt;
 const pads=[
  ...groups.map((g,i)=>[...g,["CPU","RAM","PWR"][i]]),
  ["slot",0,cy,54,7,"CART"],["ports",...link,10,8,"EXT"],
  ["ports",...jack,11,9,"AUDIO"],["speaker",...speaker,18,18,"SPK"],
  ["board",0,ly,36,5.4,"LCD"]
 ];
 return {region,groups,pads,cy,ly,link,jack,speakerAt,speaker};
}
