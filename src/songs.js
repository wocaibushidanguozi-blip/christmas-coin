// all public-domain carols; [note, beats]
const P={C:0,D:2,E:4,F:5,'F#':6,G:7,A:9,B:11};
const parse=s=>s.trim().split(/\s+/).map(x=>{const[n,b]=x.split(':');if(n==='-')return[null,+b];const o=(n.match(/'/g)||[]).length-(n.match(/,/g)||[]).length;return[72+P[n.replace(/[',]/g,'')]+12*o-5,+b]});
export const SONGS=[
 {name:'Jingle Bells',bpm:176,bar:4,lift:3,mel:"E:1 E:1 E:2 E:1 E:1 E:2 E:1 G:1 C:1.5 D:.5 E:4 F:1 F:1 F:1.5 F:.5 F:1 E:1 E:1 E:.5 E:.5 E:1 D:1 D:1 E:1 D:2 G:2 E:1 E:1 E:2 E:1 E:1 E:2 E:1 G:1 C:1.5 D:.5 E:4 F:1 F:1 F:1.5 F:.5 F:1 E:1 E:1 E:.5 E:.5 G:1 G:1 F:1 D:1 C:4",ch:"C C C C F C D G C C C C F C G C"},
 {name:'We Wish You a Merry Christmas',bpm:150,bar:3,pick:1,lift:-2,mel:"G:1 C':1 C':.5 D':.5 C':.5 B:.5 A:1 A:1 A:1 D':1 D':.5 E':.5 D':.5 C':.5 B:1 G:1 G:1 E':1 E':.5 F':.5 E':.5 D':.5 C':1 A:1 G:.5 G:.5 A:1 D':1 B:1 C':2 G:1 C':1 C':1 C':1 B:2 B:1 C':1 B:1 A:1 G:2 D':1 E':1 D':1 C':1 G':1 G:1 G:.5 G:.5 A:1 D':1 B:1 C':3",ch:"C F D G E a G C C G D G C C G C"},
 {name:'Silent Night',bpm:116,bar:3,lift:-2,mel:"G:1.5 A:.5 G:1 E:3 G:1.5 A:.5 G:1 E:3 D':2 D':1 B:3 C':2 C':1 G:3 A:2 A:1 C':1.5 B:.5 A:1 G:1.5 A:.5 G:1 E:3 A:2 A:1 C':1.5 B:.5 A:1 G:1.5 A:.5 G:1 E:3 D':2 D':1 F':1.5 D':.5 B:1 C':3 E':3 C':1 G:1 E:1 G:1.5 F:.5 D:1 C:6",ch:"C C C C G G C C F F C C F F C C G G C C C G C C"},
 {name:'Deck the Halls',bpm:168,bar:4,lift:3,mel:"G:1.5 F:.5 E:1 D:1 C:1 D:1 E:1 C:1 D:.5 E:.5 F:.5 D:.5 E:1.5 D:.5 C:1 B,:1 C:2 G:1.5 F:.5 E:1 D:1 C:1 D:1 E:1 C:1 D:.5 E:.5 F:.5 D:.5 E:1.5 D:.5 C:1 B,:1 C:2 D:1.5 E:.5 F:1 D:1 E:1.5 F:.5 G:1 D:1 E:.5 F#:.5 G:1 A:.5 B:.5 C':1 B:1 A:1 G:2 G:1.5 F:.5 E:1 D:1 C:1 D:1 E:1 C:1 A:.5 A:.5 A:.5 A:.5 G:1.5 F:.5 E:1 D:1 C:2",ch:"C C G C C C G C G C C G C C F C"}
].map(s=>({...s,mel:parse(s.mel),ch:s.ch.split(' ')}));
export const TRI={C:[0,4,7],F:[5,9,12],G:[7,11,14],D:[2,6,9],E:[4,8,11],a:[9,12,16]};
if(typeof process!=='undefined'&&process.argv?.[1]?.endsWith('songs.js'))for(const s of SONGS)console.log(s.name,s.mel.reduce((a,n)=>a+n[1],0),(s.pick||0)+s.ch.length*s.bar,s.mel.length);
