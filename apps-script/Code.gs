const APP = {
  SHEETS: {
    Doctors: ["Doctor ID","Doctor Name","Department","Access Token","Active","Created At"],
    Equipment: ["Equipment ID","Equipment Name","Model","Serial Number","Status"],
    Entries: ["Entry ID","Doctor ID","Doctor Name","Date","Entry Time","Purpose","Created At"],
    Requests: ["Request ID","Doctor ID","Doctor Name","Entry ID","Request Date","Purpose","Status","HoD Note","Decision At","Key Issued At","Key Returned At"],
    Logbook: ["Log ID","Doctor ID","Doctor Name","Date","Equipment ID","Equipment Name","Duration Minutes","Work / Training","Created At"],
    Audit: ["Event ID","Timestamp","Actor Role","Actor","Action","Reference ID","Details"]
  },
  EQUIPMENT: [
    ["EQ-01","Training Equipment 1","","","Available"],
    ["EQ-02","Training Equipment 2","","","Available"],
    ["EQ-03","Training Equipment 3","","","Available"]
  ]
};

function doGet(e) {
  const t = HtmlService.createTemplateFromFile("Index");
  t.doctorToken = (e && e.parameter && e.parameter.doctor) ? e.parameter.doctor : "";
  return t.evaluate()
    .setTitle("Orthopaedics Lab Management System")
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

function setupSystem() {
  const props = PropertiesService.getScriptProperties();
  let id = props.getProperty("SPREADSHEET_ID");
  let ss;
  if (id) {
    ss = SpreadsheetApp.openById(id);
  } else {
    ss = SpreadsheetApp.create("Orthopaedics Lab Management Records");
    props.setProperty("SPREADSHEET_ID", ss.getId());
    Object.keys(APP.SHEETS).forEach(name => {
      const sh = ss.getSheetByName(name) || ss.insertSheet(name);
      sh.clear();
      sh.getRange(1,1,1,APP.SHEETS[name].length).setValues([APP.SHEETS[name]]);
      sh.setFrozenRows(1);
    });
    const eq = ss.getSheetByName("Equipment");
    eq.getRange(2,1,APP.EQUIPMENT.length,5).setValues(APP.EQUIPMENT);
    const first = ss.getSheetByName("Sheet1");
    if (first && ss.getSheets().length > 1) ss.deleteSheet(first);
  }
  if (!props.getProperty("ADMIN_PIN")) props.setProperty("ADMIN_PIN", makePin_());
  if (!props.getProperty("HOD_PIN")) props.setProperty("HOD_PIN", makePin_());
  Logger.log("SETUP COMPLETE");
  Logger.log("Spreadsheet: " + ss.getUrl());
  Logger.log("ADMIN PIN: " + props.getProperty("ADMIN_PIN"));
  Logger.log("HOD PIN: " + props.getProperty("HOD_PIN"));
  Logger.log("Next: Deploy > New deployment > Web app; Execute as Me; access Anyone.");
  return {ok:true, spreadsheetUrl:ss.getUrl()};
}

function makePin_() {
  return Utilities.getUuid().replace(/-/g,"").slice(0,20);
}
function db_() {
  const id = PropertiesService.getScriptProperties().getProperty("SPREADSHEET_ID");
  if (!id) throw new Error("System is not initialized. Run setupSystem() first.");
  return SpreadsheetApp.openById(id);
}
function rows_(name) {
  const sh = db_().getSheetByName(name);
  if (!sh || sh.getLastRow() < 2) return [];
  return sh.getRange(2,1,sh.getLastRow()-1,sh.getLastColumn()).getValues();
}
function append_(name, row) {
  db_().getSheetByName(name).appendRow(row);
}
function id_() { return Utilities.getUuid(); }
function stamp_() { return new Date(); }
function dateText_(v) {
  return v instanceof Date ? Utilities.formatDate(v, Session.getScriptTimeZone(), "yyyy-MM-dd") : String(v || "");
}
function audit_(role, actor, action, ref, details) {
  append_("Audit",[id_(),stamp_(),role,actor,action,ref,details || ""]);
}
function doctorByToken_(token) {
  if (!token) throw new Error("Doctor link is missing.");
  const r = rows_("Doctors").find(x => String(x[3]) === String(token) && String(x[4]) === "Active");
  if (!r) throw new Error("This doctor link is invalid or inactive. Contact Lab In-charge.");
  return {id:r[0],name:r[1],department:r[2],token:r[3]};
}
function requirePin_(role, pin) {
  const key = role === "Admin" ? "ADMIN_PIN" : "HOD_PIN";
  if (!pin || String(pin) !== PropertiesService.getScriptProperties().getProperty(key)) {
    throw new Error("Incorrect " + role + " PIN.");
  }
  return true;
}
function loginAdmin(pin) { requirePin_("Admin",pin); return {ok:true,role:"Admin"}; }
function loginHod(pin) { requirePin_("HoD",pin); return {ok:true,role:"HoD"}; }
function getDoctorProfile(token) {
  const d = doctorByToken_(token);
  return {ok:true,doctor:{id:d.id,name:d.name,department:d.department}};
}
function listEquipment() {
  return rows_("Equipment").map(r=>({id:r[0],name:r[1],model:r[2],serial:r[3],status:r[4]}));
}
function adminDashboard(pin) {
  requirePin_("Admin",pin);
  return {
    doctors: rows_("Doctors").map(r=>({id:r[0],name:r[1],department:r[2],active:r[4]})),
    equipment:listEquipment(),
    entries:rows_("Entries").map(r=>({id:r[0],doctor:r[2],date:dateText_(r[3]),time:r[4],purpose:r[5]})),
    requests:rows_("Requests").map(r=>({id:r[0],doctor:r[2],date:dateText_(r[4]),purpose:r[5],status:r[6],issued:!!r[9],returned:!!r[10]})),
    logbook:rows_("Logbook").map(r=>({doctor:r[2],date:dateText_(r[3]),equipment:r[5],duration:r[6],work:r[7]}))
  };
}
function hodDashboard(pin) {
  requirePin_("HoD",pin);
  return {requests:rows_("Requests").map(r=>({id:r[0],doctor:r[2],date:dateText_(r[4]),purpose:r[5],status:r[6],note:r[7]})),
          entries:rows_("Entries").map(r=>({doctor:r[2],date:dateText_(r[3]),time:r[4],purpose:r[5]}))};
}
function addDoctor(pin, name, department) {
  requirePin_("Admin",pin);
  name=String(name||"").trim();
  if (!name) throw new Error("Doctor name is required.");
  const token = Utilities.getUuid().replace(/-/g,"") + Utilities.getUuid().replace(/-/g,"").slice(0,8);
  const doctorId = "DOC-" + Utilities.getUuid().slice(0,8).toUpperCase();
  append_("Doctors",[doctorId,name,String(department||""),token,"Active",stamp_()]);
  audit_("Admin","Lab In-charge","Doctor added",doctorId,name);
  const url = ScriptApp.getService().getUrl() + "?doctor=" + encodeURIComponent(token);
  return {ok:true,doctorId,name,link:url};
}
function setDoctorActive(pin, doctorId, active) {
  requirePin_("Admin",pin);
  const sh=db_().getSheetByName("Doctors"), data=rows_("Doctors");
  const i=data.findIndex(r=>String(r[0])===String(doctorId));
  if(i<0) throw new Error("Doctor not found.");
  sh.getRange(i+2,5).setValue(active ? "Active":"Inactive");
  audit_("Admin","Lab In-charge",active?"Doctor activated":"Doctor deactivated",doctorId,"");
  return {ok:true};
}
function doctorSubmitEntry(token, date, time, purpose) {
  const d=doctorByToken_(token);
  if(!date || !purpose) throw new Error("Date and purpose are required.");
  const entryId=id_();
  append_("Entries",[entryId,d.id,d.name,date,time||"",purpose,stamp_()]);
  audit_("Doctor",d.name,"Lab entry registered",entryId,purpose);
  return {ok:true,entryId};
}
function doctorRequestKey(token, entryId, date, purpose) {
  const d=doctorByToken_(token);
  if(!date || !purpose) throw new Error("Date and purpose are required.");
  const entry = rows_("Entries").find(r => String(r[1]) === String(d.id) && dateText_(r[3]) === String(date));
  if (!entry) throw new Error("Please register your lab entry for this date before requesting the key.");
  const reqId=id_();
  append_("Requests",[reqId,d.id,d.name,entry[0],date,purpose,"Pending","","","",""]);
  audit_("Doctor",d.name,"Key requested",reqId,purpose);
  return {ok:true,requestId:reqId};
}
function hodDecideRequest(pin, requestId, decision, note) {
  requirePin_("HoD",pin);
  if(!["Approved","Rejected"].includes(decision)) throw new Error("Invalid decision.");
  const sh=db_().getSheetByName("Requests"), data=rows_("Requests");
  const i=data.findIndex(r=>String(r[0])===String(requestId));
  if(i<0) throw new Error("Request not found.");
  if(String(data[i][6])!=="Pending") throw new Error("This request has already been decided.");
  sh.getRange(i+2,7,1,3).setValues([[decision,String(note||""),stamp_()]]);
  audit_("HoD","Head of Department","Key request "+decision,requestId,note||"");
  return {ok:true};
}
function adminKeyAction(pin, requestId, action) {
  requirePin_("Admin",pin);
  const sh=db_().getSheetByName("Requests"), data=rows_("Requests");
  const i=data.findIndex(r=>String(r[0])===String(requestId));
  if(i<0) throw new Error("Request not found.");
  const r=data[i];
  if(String(r[6])!=="Approved") throw new Error("Only HoD-approved requests can receive the key.");
  if(action==="issue") {
    if(r[9]) throw new Error("Key has already been issued.");
    sh.getRange(i+2,10).setValue(stamp_());
    audit_("Admin","Lab In-charge","Physical key issued",requestId,r[2]);
  } else if(action==="return") {
    if(!r[9]) throw new Error("Key has not been issued.");
    if(r[10]) throw new Error("Key return already confirmed.");
    sh.getRange(i+2,11).setValue(stamp_());
    audit_("Admin","Lab In-charge","Physical key returned",requestId,r[2]);
  } else throw new Error("Unknown key action.");
  return {ok:true};
}
function doctorSaveLog(token, date, equipmentId, duration, work) {
  const d=doctorByToken_(token);
  if(!date || !work) throw new Error("Date and work description are required.");
  const eq=listEquipment().find(x=>x.id===equipmentId);
  append_("Logbook",[id_(),d.id,d.name,date,equipmentId||"",eq?eq.name:"",Number(duration||0),work,stamp_()]);
  audit_("Doctor",d.name,"Daily logbook entry saved",d.id,work);
  return {ok:true};
}
function doctorMyData(token) {
  const d=doctorByToken_(token);
  return {
    doctor:{id:d.id,name:d.name,department:d.department},
    entries:rows_("Entries").filter(r=>r[1]===d.id).map(r=>({id:r[0],date:dateText_(r[3]),time:r[4],purpose:r[5]})),
    requests:rows_("Requests").filter(r=>r[1]===d.id).map(r=>({id:r[0],date:dateText_(r[4]),purpose:r[5],status:r[6],note:r[7],issued:!!r[9],returned:!!r[10]})),
    logbook:rows_("Logbook").filter(r=>r[1]===d.id).map(r=>({date:dateText_(r[3]),equipment:r[5],duration:r[6],work:r[7]})),
    equipment:listEquipment()
  };
}
