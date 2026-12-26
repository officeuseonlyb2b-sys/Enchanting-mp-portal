import { footerArt } from "./footerArt";

const falls = [
  [1587,396,1554,449], [1626,389,1589,452], [1674,383,1633,461],
  [1721,378,1682,464], [1744,375,1700,461], [1770,371,1729,461],
  [1829,365,1795,449], [1864,358,1823,442], [1892,355,1850,430]
];

export function FooterPanorama({ image, green = false, loadArt = true }: {image: string; green?: boolean; loadArt?: boolean}) {
  const sepia = image === footerArt.burgundy;
  const streams = sepia ? [
    [1636,441,1618,485],[1667,433,1649,491],[1700,428,1677,495],
    [1730,424,1706,491],[1755,421,1735,488],[1784,417,1760,491],
    [1813,414,1790,485],[1841,408,1818,486],[1870,404,1847,482]
  ] : falls;
  return <div className="emp-art" data-sepia={sepia || undefined} data-green={green || undefined} aria-hidden="true">
    {loadArt && <img className="emp-art-base" src={image} loading="lazy" decoding="async" width="2048" height="682" alt="" />}
    {footerArt.motion && <>
      <span className="emp-art-sun"/>
      <svg className="emp-art-fx" viewBox="0 0 2048 682" fill="none">
        {streams.map(([x,y,u,v],i) => <g key={i}>
          {[0,6,14,21].map((dx,j) => <path key={j} className="emp-drop"
            d={`M${x+dx} ${y} Q${u+dx+6} ${y+14} ${u+dx} ${v}`}
            strokeWidth={1+j%3} style={{animationDelay:-(i*.13+j*.22)+"s",animationDuration:(.9+(i+j)%5*.13)+"s"}}/>)}
        </g>)}
        <path d={sepia ? "M1279 472Q1290 500 1292 569" : "M1306 417Q1316 448 1316 503"} className="emp-drop" strokeWidth="2"/>
        {[0,1,2].map(i=><ellipse className="emp-ring" key={i} cx={sepia ? 1292 : 1317} cy={sepia ? 569 : 503} rx="45" ry="6" stroke="#fff3cc" strokeWidth="1.5" style={{animationDelay:-i+"s"}}/>)}
        {Array.from({length:22},(_,i)=><path key={i} className="emp-glint"
          d={`M${(sepia?1370:1388)+(i*17)%100} ${sepia ? 512+i*3 : 469+i*3.7}h${8+i%8*4}`}
          stroke="#ffe19d" strokeWidth="2" style={{animationDelay:-i*.33+"s"}}/>)}
        <path className="emp-flag" d={sepia ? "M770 126 Q783 125 792 133L810 136Q799 142 788 137L770 138Z" : "M819 141 Q831 142 839 151L855 154Q847 162 831 155L819 154Z"} fill={sepia ? "#bd6324" : "#e45a09"}/>
        <g className="emp-flock" fill="currentColor">
          {[[0,0],[39,-16],[68,10]].map(([x,y],i)=><g key={i} transform={`translate(${x} ${y})`}>
            <path className="emp-wing" style={{animationDelay:-i*.27+"s"}} d="M0 0 Q-5 -8 -14 -7Q-6 -4 0 3Q6 -5 13 -5Q7 -9 0 0"/>
          </g>)}
        </g>
      </svg>
      {loadArt && <img alt="" className="emp-mist" src={footerArt.mist} loading="lazy" decoding="async"/>}
      {loadArt && <img alt="" className="emp-mist emp-mist-high" src={footerArt.mist} loading="lazy" decoding="async"/>}
    </>}
  </div>;
}
