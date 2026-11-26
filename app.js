(function(){
  var KEY="whoowesme.v1", PINKEY="wom.pin", debts=[], filter="open", animate=true, shownTotal=0, unlocked=false, hiddenAt=0;
  var $=function(id){return document.getElementById(id)};
  var reduce=window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- data ---------- */
  function load(){try{debts=JSON.parse(localStorage.getItem(KEY))||[]}catch(e){debts=[]}}
  function save(){try{localStorage.setItem(KEY,JSON.stringify(debts))}catch(e){toast("Could not save on this browser")}}
  function naira(n){return "₦"+Math.round(n).toLocaleString("en-NG")}
  function bal(d){return Math.max(0,d.amount-d.payments.reduce(function(s,p){return s+p.amt},0))}
  function today(){var d=new Date();d.setHours(0,0,0,0);return d}
  function daysTo(d){return Math.round((new Date(d.due+"T00:00:00")-today())/86400000)}
  function isLate(d){return bal(d)>0&&d.due&&daysTo(d)<0}
  function isSoon(d){if(bal(d)<=0||!d.due)return false;var n=daysTo(d);return n>=0&&n<=7}
  function fmtDate(s){return new Date(s+"T00:00:00").toLocaleDateString("en-GB",{day:"numeric",month:"short",year:"numeric"})}
  function status(d){
    if(bal(d)===0)return{cls:"s-paid",txt:"✓ Paid"};
    if(!d.due)return{cls:"s-none",txt:"No due date"};
    var n=daysTo(d);
    if(n<0)return{cls:"s-late",txt:"Overdue by "+(-n)+(n===-1?" day":" days")};
    if(n===0)return{cls:"s-soon",txt:"Due today"};
    if(n===1)return{cls:"s-soon",txt:"Due tomorrow"};
    if(n<=7)return{cls:"s-soon",txt:"Due in "+n+" days"};
    return{cls:"s-ok",txt:"Due "+fmtDate(d.due)};
  }
  function el(tag,cls,text){var e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e}
  function toast(m){var t=$("toast");t.textContent=m;t.classList.add("show");setTimeout(function(){t.classList.remove("show")},2200)}
  function waNumber(p){var n=(p||"").replace(/\D/g,"");if(!n)return"";if(n.indexOf("234")===0)return n;if(n[0]==="0")return"234"+n.slice(1);if(n.length===10)return"234"+n;return n}

  /* ---------- effects ---------- */
  function countUp(to){
    var box=$("total"),from=shownTotal;shownTotal=to;
    if(reduce||from===to){box.textContent=naira(to);return}
    var t0=null;function step(t){if(!t0)t0=t;var p=Math.min(1,(t-t0)/650),e=1-Math.pow(1-p,3);box.textContent=naira(from+(to-from)*e);if(p<1)requestAnimationFrame(step)}
    requestAnimationFrame(step);
  }
  function confetti(){
    if(reduce)return;var box=$("confetti"),cols=["#e0ae4a","#f0c15f","#1fa855","#ffffff","#5a7bd0"];
    for(var i=0;i<34;i++){var s=el("i");s.style.left=(Math.random()*100)+"vw";s.style.background=cols[i%cols.length];
      s.style.setProperty("--dx",(Math.random()*160-80)+"px");s.style.setProperty("--r",(Math.random()*720-360)+"deg");
      s.style.animationDelay=(Math.random()*.35)+"s";box.appendChild(s)}
    setTimeout(function(){box.innerHTML=""},2400);
  }

  /* ---------- list ---------- */
  function markPaid(d){d.payments.push({amt:bal(d),date:new Date().toISOString().slice(0,10)});save();render();confetti()}
  function render(){
    var open=debts.filter(function(d){return bal(d)>0});
    countUp(open.reduce(function(s,d){return s+bal(d)},0));
    $("people").textContent=open.length;
    var late=debts.filter(isLate).length, soon=debts.filter(isSoon).length;
    $("overdue").textContent=late;
    var al=$("alert");
    if(late||soon){al.hidden=false;al.className="alert "+(late?"hot":"warm");
      al.textContent=(late?"⚠ "+late+" overdue":"")+(late&&soon?"  ·  ":"")+(soon?"⏰ "+soon+" due this week":"");
      al.onclick=function(){setFilter(late?"overdue":"soon")}}
    else al.hidden=true;
    var rows=debts.filter(function(d){return filter==="open"?bal(d)>0:filter==="soon"?isSoon(d):filter==="overdue"?isLate(d):bal(d)===0});
    rows.sort(function(a,b){return (a.due||"9999").localeCompare(b.due||"9999")});
    var ul=$("list");ul.innerHTML="";
    rows.forEach(function(d,i){
      var st=status(d);
      var li=el("li","item "+st.cls+(animate&&!reduce?" rise":""));li.tabIndex=0;
      if(animate)li.style.animationDelay=(i*60)+"ms";
      var top=el("div","top-row");
      top.appendChild(el("div","av",(d.name.trim()[0]||"?").toUpperCase()));
      var w=el("div","who");w.appendChild(el("b",null,d.name));w.appendChild(el("span",null,d.note||"Tap for details"));
      top.appendChild(w);top.appendChild(el("div","amt",bal(d)===0?naira(d.amount):naira(bal(d))));
      li.appendChild(top);
      var bot=el("div","bot-row");bot.appendChild(el("span","pill "+st.cls,st.txt));
      if(bal(d)>0){
        var r=el("button","mini-btn wa","Remind");r.onclick=function(e){e.stopPropagation();remind(d,isLate(d)?"firm":"gentle")};
        var p=el("button","mini-btn","Paid");p.onclick=function(e){e.stopPropagation();if(confirm("Mark "+d.name+" as fully paid ("+naira(bal(d))+")?")){markPaid(d);toast("Marked as paid")}};
        bot.appendChild(r);bot.appendChild(p);
      }
      li.appendChild(bot);
      li.onclick=function(){openDetail(d.id)};
      li.onkeydown=function(e){if(e.key==="Enter")openDetail(d.id)};
      ul.appendChild(li);
    });
    animate=false;
    var em=$("empty");em.hidden=rows.length>0;
    $("emptyTxt").textContent=filter==="open"?"Nobody owes you yet. Tap + to add the first record.":filter==="soon"?"Nothing due in the next 7 days.":filter==="overdue"?"Nothing overdue. Well done!":"No fully paid records yet.";
  }
  function setFilter(f){filter=f;animate=true;document.querySelectorAll(".tab").forEach(function(o){o.classList.toggle("on",o.dataset.f===f)});render()}

  /* ---------- sheets ---------- */
  function sheet(build){var b=$("sheetBody");b.innerHTML="";build(b);$("overlay").hidden=false}
  function close(){$("overlay").hidden=true}
  $("overlay").addEventListener("click",function(e){if(e.target===$("overlay"))close()});
  function field(parent,label,type,val,ph){
    parent.appendChild(el("label",null,label));
    var i=el(type==="area"?"textarea":"input");if(type!=="area")i.type=type;if(type==="number")i.inputMode="decimal";
    if(type==="tel")i.inputMode="tel";i.value=val||"";if(ph)i.placeholder=ph;if(type==="area")i.rows=2;parent.appendChild(i);return i}

  function openForm(d){
    sheet(function(b){
      b.appendChild(el("h2",null,d?"Edit record":"Add a debt"));
      b.appendChild(el("p","sub","Who owes you, and how much?"));
      var n=field(b,"Name","text",d&&d.name,"e.g. Mama Chidi");
      var p=field(b,"WhatsApp number (optional)","tel",d&&d.phone,"e.g. 0803 000 0000");
      var a=field(b,"Amount owed (₦)","number",d&&d.amount,"e.g. 25000");
      var dd=field(b,"Date it should be paid (optional)","date",d&&d.due);
      var nt=field(b,"What is it for? (optional)","area",d&&d.note,"e.g. 2 bags of rice");
      var s=el("button","btn block","Save");s.onclick=function(){
        var amt=parseFloat(a.value);
        if(!n.value.trim()){toast("Enter a name");return}
        if(!(amt>0)){toast("Enter an amount");return}
        if(d){d.name=n.value.trim();d.phone=p.value.trim();d.amount=amt;d.due=dd.value;d.note=nt.value.trim()}
        else debts.push({id:Date.now().toString(36),name:n.value.trim(),phone:p.value.trim(),amount:amt,due:dd.value,note:nt.value.trim(),payments:[],created:new Date().toISOString()});
        save();animate=true;render();close();toast("Saved")};
      b.appendChild(s);
    });
  }
  function message(d,tone){
    var what=d.note?" for "+d.note:"",amt=naira(bal(d));
    if(tone==="firm")return "Good day "+d.name+". This is a reminder that "+amt+what+" is still outstanding"+(d.due?" and was due on "+fmtDate(d.due):"")+". Please settle it today and send me the confirmation. Thank you.";
    return "Hello "+d.name+", hope you are doing well. Just a friendly reminder about the "+amt+" balance"+what+(d.due?" (due "+fmtDate(d.due)+")":"")+". Please let me know when you can settle it. Thank you!";
  }
  function remind(d,tone){window.open("https://wa.me/"+waNumber(d.phone)+"?text="+encodeURIComponent(message(d,tone)),"_blank")}
  function addToCalendar(d){
    if(!d.due){toast("Add a due date first (tap Edit)");return}
    var nx=new Date(d.due+"T00:00:00");nx.setDate(nx.getDate()+1);
    var nd=nx.getFullYear()+("0"+(nx.getMonth()+1)).slice(-2)+("0"+nx.getDate()).slice(-2),title="Collect "+naira(bal(d))+" from "+d.name;
    var s=["BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//Who Owes Me//EN","BEGIN:VEVENT","UID:"+d.id+"@whoowesme","DTSTAMP:"+new Date().toISOString().replace(/[-:]/g,"").slice(0,15)+"Z",
      "DTSTART;VALUE=DATE:"+d.due.replace(/-/g,""),"DTEND;VALUE=DATE:"+nd,"SUMMARY:"+title,
      "BEGIN:VALARM","TRIGGER:-PT15H","ACTION:DISPLAY","DESCRIPTION:"+title+" (tomorrow)","END:VALARM",
      "BEGIN:VALARM","TRIGGER:PT9H","ACTION:DISPLAY","DESCRIPTION:"+title+" (today)","END:VALARM","END:VEVENT","END:VCALENDAR"].join("\r\n");
    var a=document.createElement("a");a.href=URL.createObjectURL(new Blob([s],{type:"text/calendar"}));a.download="payment-reminder.ics";document.body.appendChild(a);a.click();a.remove();
  }
  function openDetail(id){
    var d=debts.find(function(x){return x.id===id});if(!d)return;
    sheet(function(b){
      b.appendChild(el("h2",null,d.name));
      b.appendChild(el("p","sub",(bal(d)>0?naira(bal(d))+" left of "+naira(d.amount):"Fully paid ("+naira(d.amount)+")")+(d.note?" · "+d.note:"")));
      if(bal(d)>0){
        var g=el("button","btn wa block","Send a friendly reminder");g.onclick=function(){remind(d,"gentle")};b.appendChild(g);
        var f=el("button","btn alt block","Send a firmer reminder");f.onclick=function(){remind(d,"firm")};b.appendChild(f);
        var cal=el("button","btn alt block","Remind ME on my phone calendar");cal.onclick=function(){addToCalendar(d)};b.appendChild(cal);
        var mp=el("button","btn alt block","Mark as fully paid");mp.onclick=function(){if(confirm("Mark as fully paid?")){markPaid(d);close();toast("Marked as paid")}};b.appendChild(mp);
        b.appendChild(el("label",null,"Record a payment (₦)"));
        var row=el("div","pay"),pi=el("input");pi.type="number";pi.inputMode="decimal";pi.placeholder="Amount received";
        var pb=el("button","btn","Add");pb.onclick=function(){
          var v=parseFloat(pi.value);if(!(v>0)){toast("Enter the amount received");return}
          var wasOpen=bal(d)>0;d.payments.push({amt:Math.min(v,bal(d)),date:new Date().toISOString().slice(0,10)});save();render();
          if(wasOpen&&bal(d)===0){confetti();close();toast("Fully paid!")}else{openDetail(id);toast("Payment recorded")}};
        row.appendChild(pi);row.appendChild(pb);b.appendChild(row);
      }
      if(d.payments.length){
        b.appendChild(el("label",null,"Payments received"));
        var ul=el("ul","hist");d.payments.forEach(function(p){ul.appendChild(el("li",null,fmtDate(p.date)+" — "+naira(p.amt)))});b.appendChild(ul);
      }
      var r=el("div","row");r.style.marginTop="18px";
      var e=el("button","btn alt","Edit");e.onclick=function(){openForm(d)};
      var x=el("button","btn danger","Delete");x.onclick=function(){if(confirm("Delete this record for good?")){debts=debts.filter(function(y){return y.id!==id});save();render();close();toast("Deleted")}};
      r.appendChild(e);r.appendChild(x);b.appendChild(r);
    });
  }

  /* ---------- PIN lock ---------- */
  var entry="",pinResolve=null;
  function toHex(buf){return Array.prototype.map.call(new Uint8Array(buf),function(b){return("0"+b.toString(16)).slice(-2)}).join("")}
  function hashPin(pin,salt){
    var s=salt+":"+pin;
    if(window.crypto&&crypto.subtle&&window.TextEncoder)return crypto.subtle.digest("SHA-256",new TextEncoder().encode(s)).then(toHex);
    var h=5381;for(var i=0;i<s.length;i++)h=((h<<5)+h+s.charCodeAt(i))|0;return Promise.resolve("x"+h);
  }
  function getPin(){try{return JSON.parse(localStorage.getItem(PINKEY))}catch(e){return null}}
  function buildKeys(){
    var k=$("keys");if(k.children.length)return;
    ["1","2","3","4","5","6","7","8","9","","0","⌫"].forEach(function(t){
      var b=el("button",t?"":"blank",t);b.type="button";
      b.onclick=function(){if(!t)return;if(t==="⌫")entry=entry.slice(0,-1);else if(entry.length<4)entry+=t;paintDots();if(entry.length===4&&pinResolve){var r=pinResolve,e=entry;pinResolve=null;setTimeout(function(){r(e)},120)}};
      k.appendChild(b)});
  }
  function paintDots(){Array.prototype.forEach.call($("dots").children,function(d,i){d.classList.toggle("on",i<entry.length)})}
  function askPin(title,sub){
    buildKeys();entry="";paintDots();$("lockTitle").textContent=title;$("lockSub").textContent=sub||"";$("lock").hidden=false;
    return new Promise(function(res){pinResolve=res});
  }
  function shake(msg){var d=$("dots");d.classList.remove("shake");void d.offsetWidth;d.classList.add("shake");$("lockSub").textContent=msg}
  function openApp(){unlocked=true;$("lock").hidden=true;document.body.classList.remove("locked");animate=true;render()}
  function setupPin(msg){
    return askPin("Create a 4-digit PIN",msg||"This keeps your records private.").then(function(p1){
      return askPin("Confirm your PIN","Enter it once more.").then(function(p2){
        if(p1!==p2){return setupPin("The PINs did not match. Try again.")}
        var salt=Math.random().toString(36).slice(2)+Date.now().toString(36);
        return hashPin(p1,salt).then(function(h){localStorage.setItem(PINKEY,JSON.stringify({salt:salt,hash:h}));openApp()});
      });
    });
  }
  function lockedUntil(){return parseInt(localStorage.getItem("wom.until")||"0",10)}
  function unlockFlow(msg){
    var left=Math.ceil((lockedUntil()-Date.now())/1000);
    if(left>0){return askPin("Too many tries","Wait "+left+" seconds, then try again.").then(function(){return unlockFlow()})}
    return askPin("Enter your PIN",msg).then(function(p){
      var rec=getPin();
      return hashPin(p,rec.salt).then(function(h){
        if(h===rec.hash){localStorage.removeItem("wom.fails");openApp();return}
        var f=(parseInt(localStorage.getItem("wom.fails")||"0",10)+1);localStorage.setItem("wom.fails",f);
        if(f>=5){localStorage.setItem("wom.until",Date.now()+30000);localStorage.setItem("wom.fails","0")}
        shake(f>=5?"Too many tries. Locked for 30 seconds.":"Wrong PIN. "+(5-f)+" tries left.");
        return unlockFlow($("lockSub").textContent);
      });
    });
  }
  function lockApp(){if(!getPin())return;unlocked=false;document.body.classList.add("locked");$("overlay").hidden=true;unlockFlow()}
  $("forgot").onclick=function(){
    if(confirm("Forgot your PIN? The only way in is to ERASE all records on this phone and start fresh. If you have a backup, you can restore it afterwards. Erase everything?")){
      localStorage.removeItem(KEY);localStorage.removeItem(PINKEY);localStorage.removeItem("wom.fails");localStorage.removeItem("wom.until");debts=[];pinResolve=null;setupPin();
    }};
  $("lockNow").onclick=lockApp;
  $("changePin").onclick=function(){
    var rec=getPin();$("overlay").hidden=true;document.body.classList.add("locked");
    askPin("Enter current PIN","").then(function(p){return hashPin(p,rec.salt)}).then(function(h){
      if(h!==rec.hash){openApp();toast("Wrong PIN. Nothing changed.");return}
      return setupPin("Choose your new PIN.").then(function(){toast("PIN changed")});
    });
  };
  document.addEventListener("visibilitychange",function(){
    if(document.hidden){hiddenAt=Date.now()}
    else if(unlocked&&hiddenAt&&Date.now()-hiddenAt>60000){lockApp()}
  });

  /* ---------- wiring ---------- */
  document.querySelectorAll(".tab").forEach(function(t){t.onclick=function(){setFilter(t.dataset.f)}});
  $("addBtn").onclick=function(){openForm()};
  $("themeBtn").onclick=function(){var r=document.documentElement,n=r.getAttribute("data-theme")==="dark"?"light":"dark";r.setAttribute("data-theme",n);try{localStorage.setItem("wom.theme",n)}catch(e){}};
  $("exportBtn").onclick=function(){
    var txt=JSON.stringify(debts);
    if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(txt).then(function(){toast("Backup copied")},function(){prompt("Copy this backup:",txt)})}
    else prompt("Copy this backup:",txt)};
  $("importBtn").onclick=function(){
    var t=prompt("Paste your backup here:");if(!t)return;
    try{var a=JSON.parse(t);if(!Array.isArray(a))throw 0;debts=a;save();animate=true;render();toast("Backup restored")}catch(e){toast("That backup is not valid")}};

  load();
  if(getPin())unlockFlow();else setupPin();
  if("serviceWorker"in navigator)window.addEventListener("load",function(){navigator.serviceWorker.register("sw.js").catch(function(){})});
})();
