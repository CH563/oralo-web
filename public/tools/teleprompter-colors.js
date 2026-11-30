export const PALETTES = {
  dark:{background:'#17171c',text:'#dddce4',highlight:'#c9bcff'},
  paper:{background:'#faf7ee',text:'#39372f',highlight:'#6441ad'},
  forest:{background:'#102a26',text:'#d1e4d9',highlight:'#f4db8e'},
  contrast:{background:'#111111',text:'#ffe581',highlight:'#ffffff'}
};
export function contrastRatio(a,b) {
  const luminance=hex=>{
    const colors=hex.slice(1).match(/../g).map(part=>parseInt(part,16)/255).map(n=>n<=.04045?n/12.92:((n+.055)/1.055)**2.4);
    return colors[0]*.2126+colors[1]*.7152+colors[2]*.0722;
  };
  const x=luminance(a),y=luminance(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);
}
