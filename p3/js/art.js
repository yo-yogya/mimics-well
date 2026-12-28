// The title and button legends are small bitmap drawings. All other type uses --font.
const $=id=>document.getElementById(id);
const glyphs={
  A:'0e11111f111111', B:'1e11111e11111e', C:'0f10101010100f',D:'1e11111111111e',E:'1f10101e10101f',F:'1f10101e101010',
  G:'0f10101711110e',H:'1111111f111111',I:'0e04040404040e',J:'0702020212120c',K:'11121418141211',L:'1010101010101f',
  M:'111b1515111111',N:'11191513111111',O:'0e11111111110e',P:'1e11111e101010',Q:'0e11111115120d',R:'1e11111e141211',
  S:'0f10100e01011e',T:'1f040404040404',U:'1111111111110e',V:'11111111110a04',W:'1111111515150a',X:'11110a040a1111',
  Y:'11110a04040404',Z:'1f01020408101f',"'":'04040800000000'
};
function canvas(w,h){
  const el=document.createElement('canvas');
  el.width=w;el.height=h;
  return el;
}
function word(s){
  const c=canvas(s.length*7-2,9),ctx=c.getContext('2d');
  function print(dy,col){
    ctx.fillStyle=col;
    [...s].forEach((ch,i)=>{
      const data=glyphs[ch];if(!data)return;
      for(let y=0;y<7;y++)for(let x=0;x<5;x++)
        if(parseInt(data.slice(2*y,2*y+2),16)&(16>>x))ctx.fillRect(i*7+x,y+dy,1.75,1);
    });
  }
  print(2,'#100e26');print(1,'#43304a');print(0,'#fff5d2');
  return c;
}
const initials={
  T:['#########','#########','##.###.##','#..###..#','...###...','...###...','...###...','...###...','..#####..'],
  H:['###...###','##.....##','##.....##','##.....##','#########','##.....##','##.....##','##.....##','###...###'],
  E:['########','########','##....##','##..#...','#####...','##..#...','##....##','########','########'],
  M:['###.....###','####...####','####...####','##.##.##.##','##.#####.##','##..###..##','##...#...##','##.......##','###.....###'],
  I:['#####','#####','.###.','.###.','.###.','.###.','.###.','#####','#####'],
  C:['..######','.#######','###...##','##......','##......','##......','###...##','.#######','..#####.'],
  S:['.#######','########','##....##','###.....','.######.','.....###','##....##','########','#######.'],
  W:['###.....###','##.......##','##.......##','##...#...##','##..###..##','##..###..##','##.##.##.##','####...####','.##.....##.'],
  L:['####....','###.....','###.....','###.....','###.....','###....#','###...##','########','########'],
  "'":['##','##','.#','#.','..','..','..','..','..']
};
function drawLogo(){
  const c=$('logo'),pts=[];
  let x=0;
  for(const ch of "THE MIMIC'S WELL"){
    if(ch===' '){x+=4;continue}
    const rows=initials[ch];
    rows.forEach((r,y)=>[...r].forEach((v,i)=>{if(v==='#')pts.push([x+i,y])}));
    x+=rows[0].length+1;
  }
  c.width=(x+5)*3;c.height=45;
  const ctx=c.getContext('2d');
  const cols=['#fffee4','#fffbd4','#fff4bb','#ffe99e','#ffdf89','#ffcf69','#ffca67','#ffb851','#ee963d'];
  for(const [dy,pad,color] of [[6,3,'#09081b'],[0,3,'#100d26'],[5,0,'#723142'],[3,0,'#a94725'],[0,0,null]]){
    for(const [i,j] of pts){
      ctx.fillStyle=color||cols[j];
      ctx.fillRect(8+i*3-pad,4+j*3+dy-pad,3+pad*2,3+pad*2);
    }
  }
}
const sprites={
  swap:['.........y....','.........yy...','..yyyyyyyyyy..','.yyyyyyyyyyyy.','.yy......yyy..','.yy......yy...','.........y....','....a.........','...aa......aa.','..aaa......aa.','.aaaaaaaaaaaa.','..aaaaaaaaaa..','...aa.........','....a.........'],
  heart:[
   '..####..####..','.shhhh##hhhh#.','#hwwwrhhrrrrb#','#hwwrrrrrrrrb#','#hwrrrrrrrrrb#','#hrrrrrrrrrbd#',
   '#hrrrrrrrrbbd#','.srrrrrrrbbd#.','..srrrrrbbd#..','...srrrbbd#...','....srbbd#....','.....sbd#.....','......##......'],
  gem:['...k...','..kwk..','.kwack.','kwaacc k'.replace(' ',''),'.kacck.','..kck..','...k...'],
  book:['..kkkkkkkkk..','.kggggggggk..','kgyyyyyyyyk..','kgDgggggggk..','kgDBBBBBBgk..','kgDBByBBBgk..','kgDByyyBBgk..','kgDBByBBBgk..','kgDBBBBBBgk..','kgDgggggggk..','kgkkkkkkkkk..','kywwwwwwwyk..','.kkkkkkkkkk..'],
  stairs:['........yy..','.......yyyy.','........yy..','.........y..','......yyyyy.','......ggggg.','...yyyyyyyy.','...gggggggg.','yyyyyyyyyyy.','ggggggggggg.'],
  volume:['.....yy......','....yyy...y..','...yyyy.y..y.','yyyyyyy..y.y.','yyyyyyy..y.y.','yyyyyyy..y.y.','yyyyyyy..y.y.','...yyyy.y..y.','....yyy...y..','.....yy......'],
  mute:['.....yy......','....yyy......','...yyyy.y...y','yyyyyyy..y.y.','yyyyyyy...y..','yyyyyyy..y.y.','yyyyyyy.y...y','...yyyy......','....yyy......','.....yy......'],
  help:['..yyyyy..','.yy...yy.','yy.....yy','yy.....yy','......yy.','.....yy..','...yyy...','...yy....','.........','...yy....','...yy....'],
  eye:['.........p.........','....p...ppp...p....','.....p...p...p.....','......ppppppp......','....ppwwwwwwwpp....','..ppwwwDDDaawwwpp..','.ppwwDaaaDaaDwwwpp.','ppwwDaaDDDa aDDwwwpp'.replace(' ',''),'.ppwwDaaDDaaDwwwpp.','..ppwwwDaaaDwwwpp..','....ppwwwwwwwpp....','......ppppppp......','.........p.........','........ppp........'],
  ward:['.......w.......','.....wwaww.....','...wwaaacww....','.wwaaaaaaccww..','wwacccccc cccww.'.replace(' ',''),'wacDDDDwDDDccw.','wacDDDwwwDDccw.','wacDwwwwwwwccw.','wacDDwwwwwDccw.','.wacDDwwwDccw..','.wacDDDwDDccw..','..wacDDDDccw...','...waccccccw...','....waaccw.....','.....wacw......','......ww.......'],
  sword:[
  '....................kkk','..................kkwwk','................kkwwwlk','...............kwwwlluk','..............kwwwlluk.','.......y.....kwwwlluk..','......ywy...kwwwlluk...','.......y...kwwwlluk....','..........kwwwlluk.....','.........kwwwlluk......','....kk..kwwwlluk.......','....kykkwwwlluk........','....kygkwwlluk.........','.....kygklluk...w......','......kygguk...www.....','......kgyyyk....w......','.....kdkgrgyk..........','....krdkkyggyk.........','...krdk..kkggyk........','..krdk.....kkgk........','.kygk........kk........','kyygk..................','kggk...................','.kk....................'],
  feather:[
  '...................kkkk','................kkkwwpk','..............kkwwwppvk','............kkwwwpppvvk','...........kwwwppppvvk.','.........kkwwppppAvvvk.','........kwwppppAAAvkk..','.......kwppppwAkkkk....','..w...kwpPppwAvvvvk....','.wpw.kwppPpwAvvvvk.....','..w.kwppPpwAvvvkk......','....kwpPpwAvvkk........','...kwpPpwAkkk..........','...kpppwAvvvk..........','..kpppwAvvkk...........','..kvpwAvkk......w......','..kvwAkk.......wpw.....','...kwk..........w......','..kwk...ppppp..........','.kwk..pppp.............','kwk....................','kk.....................'],
  shield:[
  '.........kkk.........','.......kkwwwkk.......','....kkkwwyyywwkkk....','.kkkwwwyygggyywwwkkk.','kwwwyyggcaaacggyywwwk','kwgggcaawwwwlaacgggyk','kygcaaawwlllaaaaccgyk','kygcaaawlllaaaaaccgyk','kygcaawlllwwaaacccgyk','kygcawlllwwwwaccccgyk','.kgcallwwwwwwwwcccgk.','.kygcllaawwwwccccgyk.','.kygcaaaacwwcccccgyk.','..kygcaaccwwccccgyk..','..kygcaaccccccccgyk..','...kygcccccccccgyk...','....kygcccccccgyk....','.....kygcccc cgyk.....'.replace(' ',''),'......kygcc cgyk......'.replace(' ',''),'.......kygggyk.......','........kyyyk........','.........kgk.........','..........k..........']
};
const paint={k:'#100d26','#':'#100b25',s:'#841333',h:'#ff8c80',w:'#fffcef',y:'#ffe5a0',g:'#d18938',r:'#ff4054',b:'#cd1843',d:'#751434',B:'#856348',D:'#242346',a:'#55e6e4',c:'#138da9',l:'#aadcff',u:'#5378bc',p:'#e0b0ff',P:'#f4deff',v:'#8749db',A:'#b975ff'};
function icon(name){
  const sprite=sprites[name];
  const c=canvas(Math.max(...sprite.map(r=>r.length)),sprite.length),ctx=c.getContext('2d');
  sprite.forEach((row,y)=>[...row].forEach((v,x)=>{
    if(paint[v]){ctx.fillStyle=paint[v];ctx.fillRect(x,y,1,1)}
  }));
  c.setAttribute('aria-hidden','true');
  return c;
}
drawLogo();
document.querySelectorAll('[data-pixel]').forEach(el=>{
  el.setAttribute('aria-label',el.textContent);el.replaceChildren(word(el.dataset.pixel));
});
document.querySelectorAll('[data-art]').forEach(el=>el.replaceChildren(icon(el.dataset.art)));
