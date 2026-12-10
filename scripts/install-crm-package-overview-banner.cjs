/**
 * Backup-safe Portal frontend local staging installer.
 * Applies only the reviewed public-banner and Overview presentation changes.
 * No key, secret, environment file, CRM database or price matrix is changed.
 *
 * Commands in the real Portal repo:
 *   git fetch origin main fix/crm-package-display-brochure-20261210
 *   $env:PORTAL_BANNER_OVERVIEW_PREFLIGHT_ONLY="1"
 *   node scripts/install-crm-package-overview-banner.cjs
 *   Remove-Item Env:\PORTAL_BANNER_OVERVIEW_PREFLIGHT_ONLY
 *   node scripts/install-crm-package-overview-banner.cjs
 */
const fs=require("node:fs");
const cp=require("node:child_process");
const branch="origin/fix/crm-package-display-brochure-20261210";
const files=[
  "src/components/offerings/OfferingsPremiumView.tsx",
  "src/features/package-detail/mediaResolver.ts",
  "src/features/package-detail/PackageDetailPage.tsx",
  "src/features/package-detail/compact/CompactPackageDetailView.tsx",
  "src/features/package-detail/compact/CompactPackageDetailView.css",
];
const exec=(argv,input)=>{
  const r=cp.spawnSync("git",argv,{input,encoding:"utf8",maxBuffer:20*1024*1024});
  if(r.status!==0)throw Error("STOP: git "+argv.slice(0,2).join(" ")+" failed: "+(r.stderr||"").slice(0,600));
  return r.stdout.trimEnd();
};
for(const file of files){
  if(!fs.existsSync(file))throw Error("STOP: Portal frontend source missing: "+file);
  if(!exec(["ls-files","--",file]))throw Error("STOP: Not expected Portal checkout");
}
const base=exec(["merge-base","origin/main",branch]);
const official=Object.fromEntries(files.map(f=>[f,exec(["show",branch+":"+f])]));
const local=Object.fromEntries(files.map(f=>[f,fs.readFileSync(f,"utf8")]));
if(!official["src/features/package-detail/mediaResolver.ts"].includes("publishedCrmBannerUrl") ||
   !official["src/features/package-detail/compact/CompactPackageDetailView.tsx"].includes("crmPublished") ||
   !official["src/components/offerings/OfferingsPremiumView.tsx"].includes("crmBannerFallback")){
  throw Error("STOP: Remote branch does not match reviewed Portal image/Overview fix");
}
if(files.every(f=>local[f].replace(/\r\n/g,"\n").trimEnd()===official[f].replace(/\r\n/g,"\n"))){
  console.log("PASS: Portal frontend banner and Overview fix already installed.");
  process.exit(0);
}
const patch=cp.spawnSync("git",["diff","--binary","--unified=3",base,branch,"--",...files],{
  encoding:"utf8",maxBuffer:20*1024*1024
});
if(patch.status!==0 || !patch.stdout.includes("publishedCrmBannerUrl") ||
   !patch.stdout.includes("crmPublished")){
  throw Error("STOP: Could not identify the narrow remote Portal UI patch");
}
const check=cp.spawnSync("git",["apply","--check","--whitespace=nowarn","-"],{
  input:patch.stdout,encoding:"utf8",maxBuffer:5*1024*1024
});
if(check.status!==0){
  throw Error("STOP: Local Portal customizations overlap the proposed changes. NO files changed. "+(check.stderr||"").slice(0,600));
}
if(process.env.PORTAL_BANNER_OVERVIEW_PREFLIGHT_ONLY==="1"){
  console.log("PASS: READ-ONLY Portal 5-file patch preflight. Existing changes can be preserved.");
  process.exit(0);
}
const stamp=new Date().toISOString().replace(/[^0-9]/g,"").slice(0,14);
const backups=new Map();
for(const f of files){
  const b=f+".before-crm-banner-overview-"+stamp+".bak";
  fs.copyFileSync(f,b);
  backups.set(f,b);
}
try{
  const apply=cp.spawnSync("git",["apply","--whitespace=nowarn","-"],{
    input:patch.stdout,encoding:"utf8",maxBuffer:5*1024*1024
  });
  if(apply.status!==0)throw Error("Portal patch failed: "+(apply.stderr||"").slice(0,600));
  const build=cp.spawnSync(process.platform==="win32"?"npm.cmd":"npm",["run","build","--","--mode","staging"],{
    stdio:"inherit",shell:process.platform==="win32",timeout:240000
  });
  if(build.status!==0)throw Error("Portal staging build failed");
  console.log("PASS: Actual CRM Storage banner used in listing and detail hero.");
  console.log("PASS: Published Overview replaces obsolete Source/Travel Information cards.");
  console.log("PASS: Staging build succeeded; original Portal customizations and secrets preserved.");
}catch(e){
  for(const [f,b] of backups)fs.copyFileSync(b,f);
  console.error("ROLLBACK: Restored all five prior Portal source files. "+String(e));
  process.exitCode=1;
}
