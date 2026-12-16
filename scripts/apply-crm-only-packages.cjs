// Apply CRM-only Our Programmes and public-safe CRM catalog changes to a
// locally customized Portal checkout. Preflight ALL files before writing.
// No git reset, checkout, staging, deployment, or database deletion.
const fs=require("node:fs"),path=require("node:path"),os=require("node:os"),cp=require("node:child_process");
const feature="origin/feature/approved-crm-portal-public-catalog-20261208";
const base="origin/main";
function git(args){return cp.execFileSync("git",args,{encoding:"utf8",maxBuffer:30*1024*1024,stdio:["ignore","pipe","pipe"]});}
function normal(s){return s.replace(/\r\n/g,"\n");}
function read(ref,p){return normal(git(["show",ref+":"+p]));}
const updates=[],temp=fs.mkdtempSync(path.join(os.tmpdir(),"portal-crm-only-"));
try{
 const changes=git(["diff","--name-status",base,feature]).trim().split(/\r?\n/).filter(Boolean);
 if(!changes.length)throw Error("No Portal changes in branch: did git fetch finish?");
 for(const line of changes){
   const parts=line.split("\t");const operation=parts[0],file=parts[1];
   if(!/^[AM]$/.test(operation)||!file||file.startsWith("..")||path.isAbsolute(file))
     throw Error("STOP: Unsupported Portal change "+line+"; no files written.");
   const target=read(feature,file);
   const local=fs.existsSync(file)?fs.readFileSync(file,"utf8"):null;
   if(operation==="A"){
     if(local!==null && normal(local)!==target)throw Error("STOP: Existing local custom Portal file: "+file+"; no files written.");
     if(local===null)updates.push({file,old:null,next:target});
     continue;
   }
   if(local===null)throw Error("STOP: Missing local Portal source: "+file+"; no files written.");
   const mine=normal(local),ancestor=read(base,file);
   if(mine===target)continue;
   let next=target;
   if(mine!==ancestor){
     const ours=path.join(temp,"ours"),theirs=path.join(temp,"theirs"),common=path.join(temp,"common");
     fs.writeFileSync(ours,mine);fs.writeFileSync(theirs,target);fs.writeFileSync(common,ancestor);
     try{next=cp.execFileSync("git",["merge-file","-p","--diff3",ours,common,theirs],{encoding:"utf8",maxBuffer:30*1024*1024,stdio:["ignore","pipe","pipe"]});}
     catch{throw Error("STOP: Local Portal custom changes conflict in "+file+"; no files written.");}
   }
   if(next!==mine)updates.push({file,old:local,next:local.includes("\r\n")?next.replace(/\n/g,"\r\n"):next});
 }
 if(!updates.length){console.log("PASS: Portal CRM-only catalogue already applied.");process.exit(0);}
 const backup=".portal-crm-only-backup-"+new Date().toISOString().replace(/[:.]/g,"-");
 fs.mkdirSync(backup);
 for(const change of updates){
   if(change.old===null)continue;
   const dest=path.join(backup,change.file);
   fs.mkdirSync(path.dirname(dest),{recursive:true});
   fs.writeFileSync(dest,change.old,"utf8");
 }
 const done=[];
 try{
   for(const item of updates){
     fs.mkdirSync(path.dirname(item.file),{recursive:true});
     fs.writeFileSync(item.file,item.next,"utf8");done.push(item);
   }
 }catch(error){
   for(const item of done.reverse()){
     if(item.old===null)fs.rmSync(item.file,{force:true});
     else fs.writeFileSync(item.file,item.old,"utf8");
   }
   throw error;
 }
 console.log("PASS: Portal Our Programmes is CRM-only. Demo package cards excluded from listing.");
 console.log("BACKUP:",backup);
 for(const x of updates)console.log("UPDATED:",x.file);
 console.log("NOTE: No Portal environment, package database, or live service was changed.");
}catch(e){console.error(e instanceof Error?e.message:e);process.exitCode=1}
finally{fs.rmSync(temp,{recursive:true,force:true})}
