const vm = require("node:vm"), fs=require("node:fs"), assert=require("node:assert/strict");
const cols=[
 "project_id project_name client_name owner_member_id venue description status is_pinned created_at updated_at".split(" "),
 "event_id project_id event_type event_name start_date end_date venue status updated_at".split(" ")
];
const grid=cols.map(h=>[h]);
let counter=0;
const env={
  Utilities:{formatDate:()=>"20270101",getUuid:()=>String(++counter)},
  SpreadsheetApp:{openById:()=>({getSheetByName:n=>{
    const i=n==="Projects"?0:1;
    return {getSheetId:()=>i,getLastRow:()=>grid[i].length,getLastColumn:()=>cols[i].length,
      getRange:(r,c,h,w=1)=>({getDisplayValues:()=>grid[i].slice(r-1,r-1+h).map(row=>row.slice(c-1,c-1+w))})};
  }})},
  Sheets:{Spreadsheets:{batchUpdate:({requests})=>{
    for(const req of requests) {
      const op=req.appendCells || req.updateCells;
      const values=op.rows[0].values.map(v=>v.userEnteredValue?.stringValue??v.userEnteredValue?.boolValue??"");
      if(req.appendCells) grid[op.sheetId].push(values);
      else grid[op.start.sheetId][op.start.rowIndex][op.start.columnIndex]=values[0];
    }
  }}}
};
vm.runInNewContext(fs.readFileSync(process.argv[2]||'apps-script/Code.gs','utf8'),env);
env.withWriteLock_=fn=>fn();
env.requireAuthorizedContext_=env.readBootstrap_=()=>({members:[{member_id:"A"}],
  projects:env.parseProjects_(grid[0]),projectEvents:env.parseProjectEvents_(grid[1])});
const p={project_name:"Demo",client_name:"Example",venue:"Hall",owner_member_id:"A",
  dates:{setup:"2027-03-01",event:"2027-03-02",teardown:"2027-03-03"}};
assert.throws(()=>env.apiCreateProject({...p,owner_member_id:"B"}));
assert.throws(()=>env.apiCreateProject({...p,dates:{setup:"2027-02-30"}}));
assert.throws(()=>env.apiCreateProject({...p,dates:{...p.dates,event:"2027-04-01"}}));
assert.equal(grid[0].length,1);
let result=env.apiCreateProject(p);
assert.equal(result.projects[0].owner_member_id,"A");
assert.equal(result.projects[0].client_name,"Example");
assert.equal(result.projectEvents.length,3);
const id=result.project_id;
grid[0][1][5]="legacy";
result=env.apiUpdateProject({...p,project_id:id,venue:"New venue",dates:{...p.dates,event:"2027-03-03",teardown:""}});
assert.equal(result.projectEvents.length,2);
assert.equal(result.projectEvents[1].venue,"New venue");
assert.equal(result.projectEvents[1].start_date,"2027-03-03");
assert.equal(result.projects[0].description,"legacy");
assert.equal(grid[1].length,4);
assert.equal(env.apiUpdateProject({project_id:id,status:"archived"}).projectEvents.length,2);
console.log("PASS create, validation, edit, dates, clearing, archive");
