// Canvas decoration only. Call once per photo after drawing the existing watermark.
export function drawFleetIvory(
  ctx: CanvasRenderingContext2D, logo: HTMLImageElement, fort: HTMLImageElement,
  w: number, h: number, strip: number
) {
  ctx.save();
  try {
    ctx.resetTransform();
    ctx.globalAlpha = 1;
    ctx.translate(0,h);
    ctx.beginPath();
    ctx.rect(0,0,w,strip);
    ctx.clip();
    const paper = ctx.createLinearGradient(0,0,w,0);
    paper.addColorStop(0,"#fff5db");
    paper.addColorStop(.55,"#fffaf0");
    paper.addColorStop(1,"#f9ebc8");
    ctx.fillStyle=paper;
    ctx.fillRect(0,0,w,strip);
    ctx.fillStyle="#bf923d";
    ctx.fillRect(0,0,w,Math.max(1,strip*.026));
    const logoRatio=logo.naturalWidth/logo.naturalHeight;
    const lh=Math.min(strip*.82,w*.115/logoRatio);
    const lw=lh*logoRatio;
    ctx.drawImage(logo,w*.023,(strip-lh)*.5,lw,lh);
    const x=w*.04+lw;
    const span=w*.53-x;
    ctx.fillStyle="#103b25";
    ctx.textAlign="left";
    ctx.textBaseline="alphabetic";
    ctx.font='bold '+strip*.42+'px Georgia, "Times New Roman", serif';
    const label="Enchanting";
    const width=Math.min(span,ctx.measureText(label).width);
    ctx.fillText(label,x,strip*.51,width);
    const sub="MADHYA PRADESH";
    ctx.font='bold '+strip*.143+'px Arial, sans-serif';
    const widths=Array.from(sub,c=>ctx.measureText(c).width);
    const gap=(width-widths.reduce((a,b)=>a+b,0))/(sub.length-1);
    let pen=x;
    Array.from(sub).forEach((c,i)=>{
      ctx.fillText(c,pen,strip*.78);
      pen+=widths[i]+gap;
    });
    const ratio=fort.naturalWidth/fort.naturalHeight;
    const fh=Math.min(strip*.91,w*.44/ratio);
    ctx.drawImage(fort,w-fh*ratio,strip-fh,fh*ratio,fh);
  } finally {
    ctx.restore();
  }
}
