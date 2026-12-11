const STORAGE_KEY = "compassionRegisters";
const ADMIN_SESSION_KEY = "fgckLwandaAdminUnlockedV7";
let rowNumber = 1;
let present = 0;
let absent = 0;
const VALID_ADMINS = [
    { username: "fgcklwanda@gmail.com", password: "lwanda.123" }
];
let adminLoggedIn = sessionStorage.getItem(ADMIN_SESSION_KEY) === "true";
let selectedChildPhoto = "";
let deferredInstallPrompt = null;

function safeElement(id) {
    return document.getElementById(id);
}

function revealRegister() {
    const loginScreen = safeElement("loginScreen");
    const appContent = safeElement("appContent");

    if(loginScreen) loginScreen.style.display = "none";
    if(appContent) {
        appContent.hidden = false;
        appContent.style.display = "block";
    }
}

function hideRegister() {
    const loginScreen = safeElement("loginScreen");
    const appContent = safeElement("appContent");

    if(loginScreen) loginScreen.style.display = "flex";
    if(appContent) {
        appContent.hidden = true;
        appContent.style.display = "none";
    }
}

function showMessage(message, type = "info"){
    const messageBox = safeElement("systemMessage");
    if(messageBox){
        messageBox.textContent = message;
        messageBox.className = `system-message show ${type}`;
    }
}

function showLoginMessage(message, type = "info"){
    const messageBox = safeElement("loginMessage");
    if(!messageBox) return;

    messageBox.textContent = message;
    messageBox.className = `login-message show ${type}`;
}

function getCurrentDate(){
    const dateInput = safeElement("date");
    if(!dateInput) return "";
    if(!dateInput.value){
        dateInput.value = new Date().toISOString().slice(0,10);
    }
    return dateInput.value;
}

function cleanText(value){
    return String(value || "").trim();
}

function validateChildInput(childNo, name){
    if(!cleanText(childNo)) {
        showMessage("Enter a valid child number.", "error");
        return false;
    }
    if(!cleanText(name)) {
        showMessage("Enter the child name.", "error");
        return false;
    }
    return true;
}

function buildAttendanceSelect(row, defaultValue = "Present"){
    const select = document.createElement("select");
    const presentOption = document.createElement("option");
    const absentOption = document.createElement("option");

    presentOption.value = "Present";
    presentOption.text = "Present";
    absentOption.value = "Absent";
    absentOption.text = "Absent";

    select.appendChild(presentOption);
    select.appendChild(absentOption);
    select.value = defaultValue;
    select.onchange = () => {
        updateStats();
        updatePercent(row);
        colorAttendance(row);
    };

    return select;
}

function createChildRow({ childNumber, childName, profile = "child-placeholder.jpg", attendance = [], remark = "" }) {
    const table = document.getElementById("register");
    const row = table.insertRow();

    row.insertCell(0).innerText = rowNumber;

    const profileCell = row.insertCell(1);
    const img = document.createElement("img");
    img.src = profile || "child-placeholder.jpg";
    img.className = "profile-pic";
    profileCell.appendChild(img);

    row.insertCell(2).innerText = childNumber;
    row.insertCell(3).innerText = childName;

    for(let i = 0; i < 7; i++){
        const cell = row.insertCell(i + 4);
        const select = buildAttendanceSelect(row, attendance[i] || "Present");
        cell.appendChild(select);
    }

    const remarkCell = row.insertCell(11);
    const remarkInput = document.createElement("input");
    remarkInput.placeholder = "Remark";
    remarkInput.value = remark;
    remarkCell.appendChild(remarkInput);

    const percentCell = row.insertCell(12);
    percentCell.innerText = "0%";

    rowNumber++;
    return row;
}

function updateAdminUI(){
    const statusEl = safeElement("adminStatus");
    const usernameInput = safeElement("adminUser");
    const passwordInput = safeElement("adminPassword");
    const loginButton = safeElement("loginAdminBtn");
    const loginScreen = safeElement("loginScreen");
    const appContent = safeElement("appContent");
    const protectedButtons = document.querySelectorAll("[data-admin-protected]");

    if(statusEl){
        statusEl.textContent = adminLoggedIn ? "Unlocked" : "Locked";
        statusEl.classList.toggle("admin-unlocked", adminLoggedIn);
        statusEl.classList.toggle("admin-locked", !adminLoggedIn);
    }

    if(usernameInput) usernameInput.disabled = adminLoggedIn;
    if(passwordInput) passwordInput.disabled = adminLoggedIn;
    if(loginButton) loginButton.disabled = adminLoggedIn;

    if(adminLoggedIn){
        revealRegister();
    } else {
        hideRegister();
    }

    protectedButtons.forEach(button => {
        button.disabled = !adminLoggedIn;
        button.title = adminLoggedIn ? "" : "Admin login required";
    });
}

function requireAdminAccess(actionName){
    if(!adminLoggedIn){
        alert(`Admin login required to ${actionName}.`);
        return false;
    }
    return true;
}

async function loginAdmin(){
    const usernameInput = safeElement("adminUser");
    const passwordInput = safeElement("adminPassword");

    const username = (usernameInput?.value || "").trim().toLowerCase();
    const password = (passwordInput?.value || "").trim();

    if(username === "fgcklwanda@gmail.com" && password === "lwanda.123"){
        adminLoggedIn = true;
        sessionStorage.setItem(ADMIN_SESSION_KEY, "true");
        if(passwordInput) passwordInput.value = "";
        showLoginMessage("Admin access granted.", "success");
        showMessage("Admin access granted.", "success");
        updateAdminUI();
        return;
    }

    try {
        const response = await fetch("/api/login", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ username, password })
        });

        if(response.ok){
            const result = await response.json();
            if(result.ok){
                adminLoggedIn = true;
                sessionStorage.setItem(ADMIN_SESSION_KEY, "true");
                if(passwordInput) passwordInput.value = "";
                showLoginMessage("Admin access granted.", "success");
                showMessage("Admin access granted.", "success");
                updateAdminUI();
                return;
            }
        }

        adminLoggedIn = false;
        sessionStorage.removeItem(ADMIN_SESSION_KEY);
        showLoginMessage("Invalid email or password.", "error");
        showMessage("Invalid email or password.", "error");
        updateAdminUI();
    } catch(error){
        adminLoggedIn = false;
        sessionStorage.removeItem(ADMIN_SESSION_KEY);
        showLoginMessage("Unable to connect to the register server.", "error");
        showMessage("Unable to connect to the register server.", "error");
        updateAdminUI();
    }
}

function logoutAdmin(){
    adminLoggedIn = false;
    sessionStorage.removeItem(ADMIN_SESSION_KEY);
    const usernameInput = safeElement("adminUser");
    const passwordInput = safeElement("adminPassword");
    if (usernameInput) usernameInput.value = "";
    if (passwordInput) passwordInput.value = "";
    showLoginMessage("Register locked. Please sign in again.", "info");
    updateAdminUI();
    showMessage("Register locked. Please sign in again.", "info");
}

// Change class profile image
function changeClassPic(){
    const file = safeElement("classPicInput")?.files[0];
    const classPic = document.querySelector(".class-pic");
    if(file && classPic){
        classPic.src = URL.createObjectURL(file);
    }
}

function addChild() {
    const childNo = cleanText(document.getElementById("childNumber").value);
    const name = cleanText(document.getElementById("childName").value);

    if(!validateChildInput(childNo, name)) return;

    createChildRow({
        childNumber: childNo,
        childName: name,
        profile: selectedChildPhoto || "",
        attendance: []
    });

    document.getElementById("childNumber").value="";
    document.getElementById("childName").value="";
    document.getElementById("childPic").value="";
    selectedChildPhoto = "";
    const preview = document.getElementById("childPicPreview");
    if(preview) { preview.src = ""; preview.hidden = true }

    updateStats();
    showMessage("Child and photo added successfully.", "success");
}

function updateStats(){
    let rows = document.querySelectorAll("#register tr");
    present=0; absent=0;
    rows.forEach(row=>{
        let selects=row.querySelectorAll("select");
        selects.forEach(s=>{
            if(s.value==="Present") present++; else absent++;
        });
        updatePercent(row);
        colorAttendance(row);
    });
    document.getElementById("present").innerText = present;
    document.getElementById("absent").innerText = absent;
    document.getElementById("totalChildren").innerText = rows.length;
}

function updatePercent(row){
    let selects=row.querySelectorAll("select");
    let p=0;
    selects.forEach(s=>{ if(s.value==="Present") p++; });
    let percent=Math.round((p/selects.length)*100);
    row.cells[12].innerText = percent+"%";
}

function colorAttendance(row){
    let selects=row.querySelectorAll("select");
    selects.forEach((s,index)=>{
        if(s.value==="Present") s.parentElement.className="present-color";
        else s.parentElement.className="absent-color";
    });
}

function searchChild(){
    let input=document.getElementById("searchInput").value.toLowerCase();
    let rows=document.querySelectorAll("#register tr");
    rows.forEach(row=>{
        let name=row.cells[3].innerText.toLowerCase();
        let number=row.cells[2].innerText.toLowerCase();
        row.style.display=(name.includes(input)||number.includes(input)) ? "" : "none";
    });
}

function filterStatus(){
    let filter=document.getElementById("filterStatus").value;
    let rows=document.querySelectorAll("#register tr");
    rows.forEach(row=>{
        let selects=row.querySelectorAll("select");
        let allPresent=true; let allAbsent=true;
        selects.forEach(s=>{
            if(s.value==="Present") allAbsent=false; else allPresent=false;
        });
        if(filter==="present" && allPresent) row.style.display="";
        else if(filter==="absent" && allAbsent) row.style.display="";
        else if(filter==="all") row.style.display="";
        else row.style.display="none";
    });
}

// Save register as CSV (optional)
function saveRegister(){
    if(!requireAdminAccess("save the register")) return;

    let teacher=document.getElementById("teacher").value || "";
    let className=document.getElementById("className").value || "";
    let date=document.getElementById("date").value || new Date().toISOString().slice(0,10);

    let rows=document.querySelectorAll("#register tr");
    if(rows.length===0){ alert("No children to save!"); return; }

    let csv=`Teacher,${teacher}\nClass,${className}\nDate,${date}\n\n`;
    csv+="No,Child No,Name,Mon,Tue,Wed,Thu,Fri,Sat,Sun,Remarks,% Present\n";

    rows.forEach(row=>{
        let data=[];
        for(let i=0;i<4;i++){
            if(i===1) continue; // skip profile image
            data.push(row.cells[i].innerText);
        }
        let selects=row.querySelectorAll("select");
        selects.forEach(s=>data.push(s.value));
        let remark=row.cells[11].querySelector("input").value;
        data.push(remark);
        data.push(row.cells[12].innerText);
        csv+=data.join(",")+"\n";
    });

    let blob=new Blob([csv],{type:"text/csv"});
    let link=document.createElement("a");
    link.href=URL.createObjectURL(blob);
    let safeTeacher = teacher.replace(/\s+/g,"_").replace(/[^\w_-]/g,"");
    let safeClass = className.replace(/\s+/g,"_").replace(/[^\w_-]/g,"");
    link.download=`${safeTeacher}_${safeClass}_Register_${date}.csv`;
    link.click();
}

// Clear register
function clearRegister(){
    if(!requireAdminAccess("clear the register")) return;

    document.getElementById("register").innerHTML="";
    rowNumber=1;
    present=0; absent=0;
    document.getElementById("present").innerText=0;
    document.getElementById("absent").innerText=0;
    document.getElementById("totalChildren").innerText=0;
}

// Auto-generate children
function generateChildren() {
    if(!requireAdminAccess("generate children")) return;

    let total = parseInt(document.getElementById("totalChildrenInput").value);
    let start = parseInt(document.getElementById("startNumberInput").value);
    if(isNaN(total) || total<1){ alert("Enter a valid total number of children"); return; }

    for(let i=0; i<total; i++){
        let childNo = start + i;
        let childName = "";

        let table = document.getElementById("register");
        let row = table.insertRow();
        row.insertCell(0).innerText = rowNumber;

        let profileCell = row.insertCell(1);
        let img = document.createElement("img");
        img.src="child-placeholder.jpg";
        img.className="profile-pic";
        profileCell.appendChild(img);

        row.insertCell(2).innerText = childNo;
        row.insertCell(3).innerText = childName;

        for(let j=0;j<7;j++){
            let cell = row.insertCell(j+4);
            let select = document.createElement("select");
            let p = document.createElement("option"); p.value="Present"; p.text="Present";
            let a = document.createElement("option"); a.value="Absent"; a.text="Absent";
            select.appendChild(p); select.appendChild(a);
            select.onchange = ()=>{ updateStats(); updatePercent(row); colorAttendance(row); };
            cell.appendChild(select);
        }

        let remarkCell = row.insertCell(11);
        let remarkInput = document.createElement("input");
        remarkInput.placeholder="Remark";
        remarkCell.appendChild(remarkInput);

        let percentCell = row.insertCell(12);
        percentCell.innerText="0%";

        rowNumber++;
    }

    updateStats();
}

function saveRegisterLocally(){
    if(!requireAdminAccess("save the register locally")) return;

    let teacher = cleanText(document.getElementById("teacher").value) || "";
    let className = cleanText(document.getElementById("className").value) || "";
    let date = getCurrentDate();

    let rows = document.querySelectorAll("#register tr");
    if(rows.length===0){
        showMessage("No children to save yet.", "error");
        return;
    }

    let children = [];
    rows.forEach(row=>{
        let child = {
            profile: row.cells[1].querySelector("img")?.src || "child-placeholder.jpg",
            number: row.cells[2].innerText,
            name: row.cells[3].innerText,
            attendance: [],
            remark: row.cells[11].querySelector("input").value,
            percent: row.cells[12].innerText
        };
        let selects = row.querySelectorAll("select");
        selects.forEach(s=>child.attendance.push(s.value));
        children.push(child);
    });

    const register = { teacher, className, date, children };
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    saved.push(register);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(saved));
    showMessage("Register saved locally.", "success");
}

function loadSavedRegisters(){
    if(!requireAdminAccess("load saved registers")) return;

    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    if(saved.length === 0){
        showMessage("No saved registers found.", "info");
        return;
    }

    const list = saved.map((item,index)=>`${index+1}: ${item.className} (${item.date})`).join("\n");
    const choice = prompt(`Enter the number of the register to load:\n\n${list}`);
    const index = parseInt(choice, 10) - 1;
    if(isNaN(index) || index < 0 || index >= saved.length){
        showMessage("Invalid register selection.", "error");
        return;
    }
    loadRegister(saved[index]);
    showMessage("Saved register loaded.", "success");
}

function loadRegister(data){
    clearRegister();
    document.getElementById("teacher").value = data.teacher;
    document.getElementById("className").value = data.className;
    document.getElementById("date").value = data.date;

    data.children.forEach(child => {
        createChildRow({
            childNumber: child.number,
            childName: child.name,
            profile: child.profile || "child-placeholder.jpg",
            attendance: child.attendance || [],
            remark: child.remark || ""
        });
    });
    updateStats();
}

function initializeApp(){
    getCurrentDate();

    const teacherInput = document.getElementById("teacher");
    const classInput = document.getElementById("className");
    const register = document.getElementById("register");

    if(teacherInput) teacherInput.value = "";
    if(classInput) classInput.value = "";

    if(register) register.innerHTML = "";
    rowNumber = 1;
    present = 0;
    absent = 0;
    const totalChildren = document.getElementById("totalChildren");
    const presentCount = document.getElementById("present");
    const absentCount = document.getElementById("absent");
    if(totalChildren) totalChildren.innerText = "0";
    if(presentCount) presentCount.innerText = "0";
    if(absentCount) absentCount.innerText = "0";
}

if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initializeApp);
} else {
    initializeApp();
}

function importCSV() {
    if(!requireAdminAccess("import a CSV file")) return;

    const file = document.getElementById("csvInput").files[0];
    if(!file) { alert("Select a CSV file first!"); return; }

    Papa.parse(file, {
        header: true,  // First row contains column names
        skipEmptyLines: true,
        complete: function(results) {
            const rows = results.data;
            rows.forEach(row => {
                let table = document.getElementById("register");
                let tr = table.insertRow();
                
                tr.insertCell(0).innerText = rowNumber;
                let profileCell = tr.insertCell(1);
                let img = document.createElement("img");
                img.src = row.Profile || "child-placeholder.jpg";
                img.className="profile-pic";
                profileCell.appendChild(img);

                tr.insertCell(2).innerText = row['Child No'];
                tr.insertCell(3).innerText = row['Name'];

                for(let i=0; i<7; i++){
                    let cell = tr.insertCell(i+4);
                    let select = document.createElement("select");
                    let p = document.createElement("option"); p.value="Present"; p.text="Present";
                    let a = document.createElement("option"); a.value="Absent"; a.text="Absent";
                    select.appendChild(p); select.appendChild(a);

                    // Set value from CSV if available
                    const days = ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
                    if(row[days[i]] && (row[days[i]].toLowerCase() === 'present' || row[days[i]].toLowerCase() === 'absent')) {
                        select.value = row[days[i]].charAt(0).toUpperCase() + row[days[i]].slice(1).toLowerCase();
                    }

                    select.onchange = ()=>{ updateStats(); updatePercent(tr); colorAttendance(tr); };
                    cell.appendChild(select);
                }

                let remarkCell = tr.insertCell(11);
                let remarkInput = document.createElement("input");
                remarkInput.placeholder="Remark";
                remarkInput.value = row['Remarks'] || "";
                remarkCell.appendChild(remarkInput);

                let percentCell = tr.insertCell(12);
                percentCell.innerText = row['% Present'] || "0%";

                rowNumber++;
            });
            updateStats();
        }
    });
}

document.addEventListener("change",function(event){
 if(event.target&&event.target.id=== "childPic"){
  const file=event.target.files[0];
  if(!file){selectedChildPhoto="";return}
  const reader=new FileReader();
  reader.onload=()=>{selectedChildPhoto=reader.result;const preview=document.getElementById("childPicPreview");if(preview){preview.src=reader.result;preview.hidden=false}};
  reader.readAsDataURL(file);
 }
});

document.addEventListener("click",function(event){
 if(!event.target.classList.contains("profile-pic"))return;
 const input=document.createElement("input");input.type="file";input.accept="image/*";
 input.onchange=()=>{const file=input.files[0];if(!file)return;const reader=new FileReader();reader.onload=()=>{event.target.src=reader.result;showMessage("Child photo loaded.","success")};reader.readAsDataURL(file)};
 input.click();
});

window.addEventListener("beforeinstallprompt", event => {
    event.preventDefault();
    deferredInstallPrompt = event;
    const installButton = document.getElementById("installAppBtn");
    if(installButton) installButton.hidden = false;
});

async function installApp(){
    if(!deferredInstallPrompt){
        showMessage("Use your browser menu and choose Install app or Add to Home screen.", "info");
        return;
    }
    deferredInstallPrompt.prompt();
    await deferredInstallPrompt.userChoice;
    deferredInstallPrompt = null;
    const installButton = document.getElementById("installAppBtn");
    if(installButton) installButton.hidden = true;
}

window.addEventListener("appinstalled", () => {
    deferredInstallPrompt = null;
    const installButton = document.getElementById("installAppBtn");
    if(installButton) installButton.hidden = true;
    showMessage("Attendance App installed successfully.", "success");
});

if("serviceWorker" in navigator){
    window.addEventListener("load", () => {
        navigator.serviceWorker.register("/sw.js").catch(() => {
            showMessage("Offline installation setup could not be completed.", "error");
        });
    });
}