(function(){
  var KEY="whoowesme.v1", PINKEY="wom.pin", debts=[], filter="open", animate=true, shownTotal=0, unlocked=false, hiddenAt=0, query="", sortBy="due", toastT=null;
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
  function toast(m,label,fn){
    var t=$("toast");t.textContent=m;t.classList.toggle("act",!!label);
    if(label){var b=el("button",null,label);b.onclick=function(){fn();t.classList.remove("show")};t.appendChild(b)}
    t.classList.add("show");clearTimeout(toastT);toastT=setTimeout(function(){t.classList.remove("show")},label?6500:2200)}
  var HUES=[212,262,330,12,32,152,188,282];
  function hue(n){var h=0;for(var i=0;i<n.length;i++)h=(h*31+n.charCodeAt(i))|0;return HUES[Math.abs(h)%HUES.length]}
  function avatar(n){var a=el("div","av",(n.trim()[0]||"?").toUpperCase()),h=hue(n);a.style.background="linear-gradient(145deg,hsl("+h+",55%,48%),hsl("+(h+22)+",60%,36%))";return a}
  function lastPay(d){return d.payments.length?d.payments[d.payments.length-1].date:null}
  function paidSum(d){return d.payments.reduce(function(s,p){return s+p.amt},0)}
  function key(n){return n.trim().toLowerCase().replace(/\s+/g," ")}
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
  var FILTERS=["open","soon","overdue","paid"],SORTS={due:"Due date",amount:"Amount",name:"Name"};
  function markPaid(d){d.payments.push({amt:bal(d),date:new Date().toISOString().slice(0,10)});save();render();confetti()}
  function monthKey(){var d=new Date();return d.getFullYear()+"-"+("0"+(d.getMonth()+1)).slice(-2)}
  function collectedThisMonth(){var m=monthKey();return debts.reduce(function(s,d){return s+d.payments.reduce(function(t,p){return t+(String(p.date).slice(0,7)===m?p.amt:0)},0)},0)}
  function render(){
    var open=debts.filter(function(d){return bal(d)>0});
    countUp(open.reduce(function(s,d){return s+bal(d)},0));
    $("people").textContent=open.length;
    var late=debts.filter(isLate).length, soon=debts.filter(isSoon).length;
    $("overdue").textContent=late;
    $("collMonth").textContent=naira(collectedThisMonth());
    var al=$("alert");
    if(late||soon){al.hidden=false;al.className="alert "+(late?"hot":"warm");
      al.textContent=(late?"⚠ "+late+" overdue":"")+(late&&soon?"  ·  ":"")+(soon?"⏰ "+soon+" due this week":"");
      al.onclick=function(){setFilter(late?"overdue":"soon")}}
    else al.hidden=true;
    var lb=parseInt(localStorage.getItem("wom.lastbackup")||"0",10);
    $("nudge").hidden=!(debts.length>=2&&(!lb||Date.now()-lb>14*86400000));
    $("find").style.display=debts.length?"flex":"none";
    var q=query.trim().toLowerCase();
    var rows=debts.filter(function(d){return filter==="open"?bal(d)>0:filter==="soon"?isSoon(d):filter==="overdue"?isLate(d):bal(d)===0});
    if(q)rows=rows.filter(function(d){return (d.name+" "+(d.note||"")).toLowerCase().indexOf(q)>-1});
    rows.sort(function(a,b){
      if(filter==="paid")return String(lastPay(b)||"").localeCompare(String(lastPay(a)||""));
      if(sortBy==="amount")return bal(b)-bal(a);
      if(sortBy==="name")return a.name.localeCompare(b.name);
      return (a.due||"9999").localeCompare(b.due||"9999")});
    $("sortBtn").textContent=SORTS[sortBy];$("sortBtn").style.display=filter==="paid"?"none":"";
    var note=$("archNote");
    if(filter==="paid"){var done=debts.filter(function(d){return bal(d)===0}),tot=done.reduce(function(s,d){return s+d.amount},0);note.hidden=!done.length;note.textContent=done.length+" paid record"+(done.length===1?"":"s")+" · "+naira(tot)+" collected. Newest first."}else note.hidden=true;
    var ul=$("list");ul.innerHTML="";
    rows.forEach(function(d,i){
      var st=status(d),isOpen=bal(d)>0,part=isOpen&&d.payments.length>0;
      var li=el("li","item "+st.cls+(animate&&!reduce?" rise":""));li.tabIndex=0;
      if(animate)li.style.animationDelay=(i*55)+"ms";
      var top=el("div","top-row");
      top.appendChild(avatar(d.name));
      var w=el("div","who");w.appendChild(el("b",null,d.name));w.appendChild(el("span",null,d.note||(isOpen?"Tap to view or edit":"Paid in full")));
      top.appendChild(w);
      var am=el("div","amt");am.appendChild(el("b",null,isOpen?naira(bal(d)):naira(d.amount)));
      if(part)am.appendChild(el("small",null,"of "+naira(d.amount)));
      top.appendChild(am);li.appendChild(top);
      if(part){var pg=el("div","prog"),pi=el("i");pi.style.width=Math.min(100,Math.round(paidSum(d)/d.amount*100))+"%";pg.appendChild(pi);li.appendChild(pg)}
      var bot=el("div","bot-row");bot.appendChild(el("span","pill "+st.cls,isOpen?st.txt:"Paid "+fmtDate(lastPay(d)||d.due||new Date().toISOString().slice(0,10))));
      if(isOpen){
        var p=el("button","mini-btn","Paid");p.onclick=function(e){e.stopPropagation();if(confirm("Mark "+d.name+" as fully paid ("+naira(bal(d))+")?")){markPaid(d);toast("Moved to Archive")}};
        var r=el("button","mini-btn wa","Remind");r.onclick=function(e){e.stopPropagation();remind(d,message(d,isLate(d)?"firm":"gentle"))};
        bot.appendChild(p);bot.appendChild(r);
      }else{
        var u=el("button","mini-btn","Reopen");u.onclick=function(e){e.stopPropagation();if(confirm("Reopen this record? The last payment will be removed.")){d.payments.pop();save();render();toast("Reopened")}};
        bot.appendChild(u);
      }
      li.appendChild(bot);
      li.onclick=function(){openDetail(d.id)};
      li.onkeydown=function(e){if(e.key==="Enter")openDetail(d.id)};
      ul.appendChild(li);
    });
    animate=false;
    var em=$("empty");em.hidden=rows.length>0;
    $("emptyTxt").textContent=q?"No records match your search.":filter==="open"?"Nobody owes you yet. Tap + to add the first record.":filter==="soon"?"Nothing due in the next 7 days.":filter==="overdue"?"Nothing overdue. Well done!":"Paid records will be kept here as your archive.";
  }
  function setFilter(f){filter=f;animate=true;$("tabs").style.setProperty("--i",FILTERS.indexOf(f));document.querySelectorAll(".tab").forEach(function(o){o.classList.toggle("on",o.dataset.f===f)});render()}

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
      b.appendChild(el("p","sub",d?"Change anything below, then tap Save. Received so far: "+naira(paidSum(d))+".":"Who owes you, and how much?"));
      var n=field(b,"Name","text",d&&d.name,"e.g. Mama Chidi");
      var p=field(b,"WhatsApp number (optional)","tel",d&&d.phone,"e.g. 0803 000 0000");
      var a=field(b,"Amount owed (₦)","number",d&&d.amount,"e.g. 25000");
      var dd=field(b,"Date it should be paid (optional)","date",d&&d.due);
      var nt=field(b,"What is it for? (optional)","area",d&&d.note,"e.g. 2 bags of rice");
      var s=el("button","btn block","Save");s.onclick=function(){
        var amt=parseFloat(a.value);
        if(!n.value.trim()){toast("Enter a name");return}
        if(!(amt>0)){toast("Enter an amount");return}
        if(d&&amt<paidSum(d)&&!confirm("This amount is less than the "+naira(paidSum(d))+" already received, so the record will show as fully paid. Continue?"))return;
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
  function remind(d,text){window.open("https://wa.me/"+waNumber(d.phone)+"?text="+encodeURIComponent(text),"_blank")}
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
  function deleteDebt(d){
    var idx=debts.indexOf(d);debts.splice(idx,1);save();render();close();
    toast("Deleted","Undo",function(){debts.splice(Math.min(idx,debts.length),0,d);save();animate=true;render()});
  }
  function openDetail(id){
    var d=debts.find(function(x){return x.id===id});if(!d)return;
    sheet(function(b){
      var head=el("div","dh");head.appendChild(avatar(d.name));
      var hw=el("div");hw.appendChild(el("h2",null,d.name));
      hw.appendChild(el("p","sub",(bal(d)>0?naira(bal(d))+" left of "+naira(d.amount):"Fully paid ("+naira(d.amount)+")")+(d.note?" · "+d.note:"")));
      head.appendChild(hw);b.appendChild(head);
      var eb=el("button","btn alt block","✎  Edit name, amount, date or note");eb.onclick=function(){openForm(d)};b.appendChild(eb);
      if(d.payments.length&&bal(d)>0){var pg=el("div","prog"),pi=el("i");pi.style.width=Math.min(100,Math.round(paidSum(d)/d.amount*100))+"%";pg.appendChild(pi);b.appendChild(pg)}
      if(bal(d)>0){
        b.appendChild(el("label",null,"Message to send (you can edit it)"));
        var tone=isLate(d)?"firm":"gentle";
        var seg=el("div","seg"),g1=el("button",tone==="gentle"?"on":"","Friendly"),g2=el("button",tone==="firm"?"on":"","Firm");
        var ta=el("textarea");ta.rows=4;ta.value=message(d,tone);
        g1.onclick=function(){g1.className="on";g2.className="";ta.value=message(d,"gentle")};
        g2.onclick=function(){g2.className="on";g1.className="";ta.value=message(d,"firm")};
        seg.appendChild(g1);seg.appendChild(g2);b.appendChild(seg);b.appendChild(ta);
        var g=el("button","btn wa block","Send on WhatsApp");g.onclick=function(){remind(d,ta.value)};b.appendChild(g);
        var cal=el("button","btn alt block","Remind ME on my phone calendar");cal.onclick=function(){addToCalendar(d)};b.appendChild(cal);
        b.appendChild(el("label",null,"Record a payment (₦)"));
        var row=el("div","pay"),pi2=el("input");pi2.type="number";pi2.inputMode="decimal";pi2.placeholder="Amount received";
        var pb=el("button","btn","Add");pb.onclick=function(){
          var v=parseFloat(pi2.value);if(!(v>0)){toast("Enter the amount received");return}
          var wasOpen=bal(d)>0;d.payments.push({amt:Math.min(v,bal(d)),date:new Date().toISOString().slice(0,10)});save();render();
          if(wasOpen&&bal(d)===0){confetti();close();toast("Fully paid! Moved to Archive")}else{openDetail(id);toast("Payment recorded")}};
        row.appendChild(pi2);row.appendChild(pb);b.appendChild(row);
        var mp=el("button","btn alt block","Mark as fully paid");mp.onclick=function(){if(confirm("Mark as fully paid?")){markPaid(d);close();toast("Moved to Archive")}};b.appendChild(mp);
      }
      if(d.payments.length){
        b.appendChild(el("label",null,"Payments received"));
        var ul=el("ul","hist");d.payments.forEach(function(p,i){var li=el("li");li.appendChild(el("span",null,fmtDate(p.date)));var r=el("span","pr");r.appendChild(el("b",null,naira(p.amt)));var x=el("button","rm","Remove");x.onclick=function(){if(confirm("Remove this payment of "+naira(p.amt)+"?")){d.payments.splice(i,1);save();render();openDetail(id);toast("Payment removed")}};r.appendChild(x);li.appendChild(r);ul.appendChild(li)});b.appendChild(ul);
      }
      var same=debts.filter(function(x){return key(x.name)===key(d.name)});
      if(same.length>1){
        var owed=same.reduce(function(s,x){return s+bal(x)},0),all=same.reduce(function(s,x){return s+x.amount},0);
        var pr=el("div","person");pr.innerHTML="";
        pr.appendChild(el("b",null,"History with "+d.name+": "));
        pr.appendChild(document.createTextNode(same.length+" records, "+naira(all)+" lent in total, "+naira(owed)+" still owed."));
        b.appendChild(pr);
      }
      var r=el("div","row");r.style.marginTop="18px";
      var e=el("button","btn alt","Edit");e.onclick=function(){openForm(d)};
      var x=el("button","btn danger","Delete");x.onclick=function(){if(confirm("Delete this record? You can undo right after.")){deleteDebt(d)}};
      r.appendChild(e);r.appendChild(x);b.appendChild(r);
    });
  }
  function openInsights(){
    var paid=debts.filter(function(d){return bal(d)===0}),open=debts.filter(function(d){return bal(d)>0});
    var owed=open.reduce(function(s,d){return s+bal(d)},0),got=debts.reduce(function(s,d){return s+paidSum(d)},0),lent=debts.reduce(function(s,d){return s+d.amount},0);
    var lateAmt=debts.filter(isLate).reduce(function(s,d){return s+bal(d)},0);
    var days=[];paid.forEach(function(d){var lp=lastPay(d);if(lp&&d.created){var n=Math.round((new Date(lp+"T00:00:00")-new Date(String(d.created).slice(0,10)+"T00:00:00"))/86400000);if(n>=0)days.push(n)}});
    var avg=days.length?Math.round(days.reduce(function(s,n){return s+n},0)/days.length):null;
    var per={};open.forEach(function(d){var k=key(d.name);per[k]=per[k]||{n:d.name,v:0};per[k].v+=bal(d)});
    var top=Object.keys(per).map(function(k){return per[k]}).sort(function(a,b){return b.v-a.v}).slice(0,4);
    sheet(function(b){
      b.appendChild(el("h2",null,"Insights"));
      b.appendChild(el("p","sub","How your money is moving."));
      var t=el("div","tiles");
      [["Still owed",naira(owed)],["Collected so far",naira(got)],["Collected this month",naira(collectedThisMonth())],["Overdue amount",naira(lateAmt)],
       ["Collection rate",lent?Math.round(got/lent*100)+"%":"-"],["Average days to get paid",avg===null?"-":avg+" days"]].forEach(function(x){
        var c=el("div","tile");c.appendChild(el("small",null,x[0]));c.appendChild(el("b",null,x[1]));t.appendChild(c)});
      b.appendChild(t);
      if(top.length){
        b.appendChild(el("label",null,"Who owes you most"));
        var bars=el("div","bars");
        top.forEach(function(p){var row=el("div","b"),l=el("div");l.appendChild(el("span",null,""));l.innerHTML="";l.appendChild(el("b",null,p.n));l.appendChild(el("b",null,naira(p.v)));
          var s=el("span");s.style.width=Math.max(6,Math.round(p.v/top[0].v*100))+"%";row.appendChild(l);row.appendChild(s);bars.appendChild(row)});
        b.appendChild(bars);
      }
      var c=el("button","btn block","Close");c.onclick=close;b.appendChild(c);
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
      var b=el("button",t?"":"blank bio-key",t);b.type="button";if(!t){b.setAttribute("aria-label","Unlock with biometrics");b.innerHTML=bioIcon()}var flash=function(){if(!t)return;b.classList.remove("tap");void b.offsetWidth;b.classList.add("tap")};b.addEventListener("pointerdown",flash);b.addEventListener("touchstart",flash,{passive:true});b.addEventListener("animationend",function(){b.classList.remove("tap")});
      b.onclick=function(){if(!t){if(b.classList.contains("on"))bioUnlock();return}if(t==="⌫")entry=entry.slice(0,-1);else if(entry.length<4)entry+=t;paintDots();if(entry.length===4&&pinResolve){var r=pinResolve,e=entry;pinResolve=null;setTimeout(function(){r(e)},120)}};
      k.appendChild(b)});
    showBioBtn(bioShow);
  }
  function paintDots(){Array.prototype.forEach.call($("dots").children,function(d,i){d.classList.toggle("on",i<entry.length)})}
  function askPin(title,sub){
    buildKeys();entry="";paintDots();$("lockTitle").textContent=title;$("lockSub").textContent=sub||"";$("lock").hidden=false;
    return new Promise(function(res){pinResolve=res});
  }
  function shake(msg){var d=$("dots");d.classList.remove("shake");void d.offsetWidth;d.classList.add("shake");$("lockSub").textContent=msg}
  function openApp(){unlocked=true;showBioBtn(false);$("installBanner").hidden=standalone()||!!lsGet("wom.noinstall");$("lock").hidden=true;document.body.classList.remove("locked");animate=true;render();setTimeout(function(){if(getRec()&&!lsGet("wom.bioasked")&&bioSupported&&!bioId()&&$("overlay").hidden)offerBio()},900)}
  function setupPin(msg){
    showBioBtn(false);
    return askPin("Create a 4-digit PIN",msg||"This keeps your records private.").then(function(p1){
      return askPin("Confirm your PIN","Enter it once more.").then(function(p2){
        if(p1!==p2){return setupPin("The PINs did not match. Try again.")}
        var salt=Math.random().toString(36).slice(2)+Date.now().toString(36);
        return hashPin(p1,salt).then(function(h){localStorage.setItem(PINKEY,JSON.stringify({salt:salt,hash:h}));openApp();ensureRecovery()});
      });
    });
  }
  function lockedUntil(){return parseInt(localStorage.getItem("wom.until")||"0",10)}
  function unlockFlow(msg){
    var left=Math.ceil((lockedUntil()-Date.now())/1000);
    showBioBtn(left<=0);
    if(left>0){return askPin("Too many tries","Wait "+left+" seconds, then try again.").then(function(){return unlockFlow()})}
    return askPin("Enter your PIN",msg).then(function(p){
      var rec=getPin();
      return hashPin(p,rec.salt).then(function(h){
        if(h===rec.hash){localStorage.removeItem("wom.fails");localStorage.removeItem("wom.bf");$("dots").classList.add("ok");return new Promise(function(r){setTimeout(r,260)}).then(function(){$("dots").classList.remove("ok");openApp()})}
        var f=(parseInt(localStorage.getItem("wom.fails")||"0",10)+1);localStorage.setItem("wom.fails",f);
        if(f>=5){localStorage.setItem("wom.until",Date.now()+30000);localStorage.setItem("wom.fails","0")}
        shake(f>=5?"Too many tries. Locked for 30 seconds.":"Wrong PIN. "+(5-f)+" tries left.");
        return unlockFlow($("lockSub").textContent);
      });
    });
  }
  function lockApp(){if(!getPin())return;unlocked=false;document.body.classList.add("locked");$("overlay").hidden=true;unlockFlow()}
  /* ---------- recovery code ---------- */
  var RECKEY="wom.rec",ALPHA="ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  function getRec(){try{return JSON.parse(localStorage.getItem(RECKEY))}catch(e){return null}}
  function normCode(c){return String(c||"").toUpperCase().replace(/[^A-Z0-9]/g,"")}
  function randomCode(){
    var out="",arr=new Uint8Array(8);
    if(window.crypto&&crypto.getRandomValues)crypto.getRandomValues(arr);else for(var i=0;i<8;i++)arr[i]=Math.floor(Math.random()*256);
    for(var k=0;k<8;k++)out+=ALPHA[arr[k]%ALPHA.length];
    return out.slice(0,4)+"-"+out.slice(4);
  }
  function makeRecovery(first){
    var code=randomCode(),salt=Math.random().toString(36).slice(2)+Date.now().toString(36);
    return hashPin(normCode(code),salt).then(function(h){
      localStorage.setItem(RECKEY,JSON.stringify({salt:salt,hash:h}));
      sheet(function(b){
        b.appendChild(el("h2",null,"Save your recovery code"));
        b.appendChild(el("p","sub","If you ever forget your PIN, this code lets you set a new one and keep all your records. Write it down or take a screenshot. It is shown only once."));
        b.appendChild(el("div","reccode",code));
        var c=el("button","btn alt block","Copy code");c.onclick=function(){
          if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(code).then(function(){toast("Code copied")},function(){prompt("Copy this code:",code)});else prompt("Copy this code:",code)};
        var d=el("button","btn block","I have saved it");d.onclick=function(){close();if(first)setTimeout(offerBio,250)};
        b.appendChild(c);b.appendChild(d);
      });
    });
  }
  function ensureRecovery(){if(!getRec())makeRecovery(true)}
  function eraseAll(){
    localStorage.removeItem(KEY);localStorage.removeItem(PINKEY);localStorage.removeItem(RECKEY);localStorage.removeItem("wom.bio");localStorage.removeItem("wom.fails");localStorage.removeItem("wom.until");debts=[];pinResolve=null;setupPin();
  }
  $("forgot").onclick=function(){
    var rec=getRec();
    if(rec){
      var c=prompt("Enter your recovery code (it looks like K7M2-9QXP):");
      if(c===null)return;
      hashPin(normCode(c),rec.salt).then(function(h){
        if(h===rec.hash){
          localStorage.removeItem(PINKEY);localStorage.removeItem(RECKEY);localStorage.removeItem("wom.fails");localStorage.removeItem("wom.until");
          pinResolve=null;setupPin("Code accepted. Choose a new PIN. Your records are safe.");
        }else if(confirm("That code is not right. Do you want to ERASE all records on this phone and start fresh instead?")){eraseAll()}
        else shake("That code is not right.");
      });
    }else if(confirm("You have no recovery code, so the only way in is to ERASE all records on this phone and start fresh. If you have a backup you can restore it afterwards. Erase everything?")){eraseAll()}
  };
  $("recBtn").onclick=function(){if(!getRec()||confirm("Make a new recovery code? The old one will stop working.")){makeRecovery()}};
  $("lockNow").onclick=lockApp;
  $("changePin").onclick=function(){
    var rec=getPin();showBioBtn(false);$("overlay").hidden=true;document.body.classList.add("locked");
    askPin("Enter current PIN","").then(function(p){return hashPin(p,rec.salt)}).then(function(h){
      if(h!==rec.hash){openApp();toast("Wrong PIN. Nothing changed.");return}
      return setupPin("Choose your new PIN.").then(function(){toast("PIN changed")});
    });
  };
  document.addEventListener("visibilitychange",function(){
    if(document.hidden){hiddenAt=Date.now()}
    else if(unlocked&&hiddenAt&&Date.now()-hiddenAt>60000){lockApp()}
  });

  /* ---------- biometrics (Face ID / Touch ID / fingerprint) ---------- */
  var BIOKEY="wom.bio",bioSupported=false,bioShow=false;
  function lsGet(k){try{return localStorage.getItem(k)}catch(e){return null}}
  function bioId(){return lsGet(BIOKEY)}
  function toB64(buf){var s="",a=new Uint8Array(buf);for(var i=0;i<a.length;i++)s+=String.fromCharCode(a[i]);return btoa(s)}
  function fromB64(s){var b=atob(s),a=new Uint8Array(b.length);for(var i=0;i<b.length;i++)a[i]=b.charCodeAt(i);return a}
  function rnd(n){var a=new Uint8Array(n);crypto.getRandomValues(a);return a}
  function bioName(){return "Face ID / fingerprint"}
  function isFaceDevice(){return /iPhone/.test(navigator.userAgent)&&Math.max(screen.width,screen.height)>=812}
  function bioIcon(){
    var sw=' fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"';
    return isFaceDevice()
      ?'<svg viewBox="0 0 32 32"'+sw+' aria-hidden="true"><path d="M4 11V8a4 4 0 0 1 4-4h3M21 4h3a4 4 0 0 1 4 4v3M28 21v3a4 4 0 0 1-4 4h-3M11 28H8a4 4 0 0 1-4-4v-3"/><path d="M12 12v2.5M20 12v2.5M16 12v5h-1.5M12 22c2.5 2 5.5 2 8 0"/><line class="sl" x1="7" y1="7" x2="25" y2="7"/></svg>'
      :'<svg viewBox="0 0 32 32"'+sw+' aria-hidden="true"><path d="M6 12a10 10 0 0 1 20 0"/><path d="M9 28c-1-3-1-6-1-9a8 8 0 0 1 16 0c0 3 .5 6 1.5 8"/><path d="M13 29c-.8-3-1-6-1-10a4 4 0 0 1 8 0c0 3 .5 5.5 1 7"/><path d="M16 19c0 4 .4 6.5 1 8.5"/><line class="sl" x1="5" y1="7" x2="27" y2="7"/></svg>';
  }
  function bioBlocked(){return parseInt(lsGet("wom.bf")||"0",10)>=5}
  function bioKeyEl(){return document.querySelector(".bio-key")}
  function showBioBtn(on){bioShow=on;var k=bioKeyEl();if(k)k.classList.toggle("on",!!(on&&bioSupported&&bioId()&&!bioBlocked()))}
  function paintBio(){var t=$("bioToggle");t.hidden=!bioSupported;t.textContent=bioName()+" unlock: "+(bioId()?"On":"Off");showBioBtn(bioShow)}
  function bioCheck(){
    try{if(window.isSecureContext&&window.PublicKeyCredential&&PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable&&navigator.credentials){
      PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable().then(function(ok){bioSupported=!!ok;paintBio()}).catch(function(){})}}catch(e){}
  }
  function enableBio(){
    navigator.credentials.create({publicKey:{challenge:rnd(32),rp:{name:"Who Owes Me"},user:{id:rnd(16),name:"owner",displayName:"Owner"},
      pubKeyCredParams:[{type:"public-key",alg:-7},{type:"public-key",alg:-257}],
      authenticatorSelection:{authenticatorAttachment:"platform",userVerification:"required",residentKey:"discouraged"},timeout:60000,attestation:"none"}})
    .then(function(cred){localStorage.setItem(BIOKEY,toB64(cred.rawId));paintBio();toast("Biometric unlock is on")})
    .catch(function(){toast("Could not turn it on")});
  }
  function bioUnlock(){
    var id=bioId(),k=bioKeyEl();if(!id||bioBlocked()||(k&&k.classList.contains("scan")))return;
    if(k){k.classList.remove("good");k.classList.add("scan")}
    navigator.credentials.get({publicKey:{challenge:rnd(32),allowCredentials:[{type:"public-key",id:fromB64(id),transports:["internal"]}],userVerification:"required",timeout:60000}})
    .then(function(){
      localStorage.removeItem("wom.bf");localStorage.removeItem("wom.fails");
      if(k){k.classList.remove("scan");k.classList.add("good")}
      $("lock").classList.add("out");
      setTimeout(function(){pinResolve=null;$("lock").classList.remove("out");if(k)k.classList.remove("good");openApp()},340);
    })
    .catch(function(){
      if(k)k.classList.remove("scan");
      var n=parseInt(lsGet("wom.bf")||"0",10)+1;localStorage.setItem("wom.bf",String(n));
      if(n>=5){showBioBtn(true);shake("Too many tries. Use your PIN.")}
      else shake("Not recognised. "+(5-n)+" tries left, or use your PIN.");
    });
  }
  function offerBio(){
    if(!bioSupported||bioId())return;
    try{localStorage.setItem("wom.bioasked","1")}catch(e){}
    sheet(function(b){
      var ic=el("div","bigbio");ic.innerHTML=bioIcon();b.appendChild(ic);
      b.appendChild(el("h2",null,"Unlock faster"));
      b.appendChild(el("p","sub","Use "+bioName()+" instead of typing your PIN. There is no selfie screen: your phone checks privately. Your PIN stays as a backup, and after 5 failed tries only the PIN works."));
      var y=el("button","btn block","Turn on");y.onclick=function(){close();enableBio()};
      var n=el("button","btn alt block","Not now");n.onclick=close;
      b.appendChild(y);b.appendChild(n);
    });
  }
  $("bioToggle").onclick=function(){
    if(bioId()){if(confirm("Turn off "+bioName()+" unlock? You will use your PIN.")){localStorage.removeItem(BIOKEY);localStorage.removeItem("wom.bf");paintBio();toast("Turned off")}}
    else enableBio();
  };

  /* ---------- install guide ---------- */
  var deferredInstall=null;
  window.addEventListener("beforeinstallprompt",function(e){e.preventDefault();deferredInstall=e});
  function standalone(){return (window.matchMedia&&matchMedia("(display-mode: standalone)").matches)||navigator.standalone===true}
  function openInstall(){
    try{localStorage.setItem("wom.noinstall","1")}catch(e){}
    $("installBanner").hidden=true;
    sheet(function(b){
      b.appendChild(el("h2",null,"Install on your phone"));
      b.appendChild(el("p","sub","Put Who Owes Me on your home screen so it opens like a normal app, full screen and offline."));
      if(deferredInstall){var ib=el("button","btn block","Install now");ib.onclick=function(){deferredInstall.prompt();deferredInstall=null;close()};b.appendChild(ib)}
      function steps(title,list){b.appendChild(el("h3",null,title));var ol=el("ol","steps");list.forEach(function(s){ol.appendChild(el("li",null,s))});b.appendChild(ol)}
      steps("iPhone (use Safari)",["Open the app link in Safari, not inside WhatsApp or another app.","Tap the Share button (the square with an arrow pointing up).","Scroll down and tap Add to Home Screen.","Tap Add. The icon appears on your home screen."]);
      steps("Android (use Chrome)",["Open the app link in Chrome.","Tap the three dots menu at the top right.","Tap Install app, or Add to Home screen.","Tap Install. The icon appears on your home screen."]);
      b.appendChild(el("div","warn","Important: the installed app and the browser keep their records separately. Install first, then add your records. If you already have records in the browser, tap Settings > Save backup file, then open the installed app and use Restore from file."));
      var c=el("button","btn alt block","Close");c.onclick=close;b.appendChild(c);
    });
  }
  $("installBtn").onclick=openInstall;
  $("installBanner").onclick=openInstall;

  /* ---------- wiring ---------- */
  document.querySelectorAll(".tab").forEach(function(t){t.onclick=function(){setFilter(t.dataset.f)}});
  $("addBtn").onclick=function(){openForm()};
  $("themeBtn").onclick=function(){var r=document.documentElement,n=r.getAttribute("data-theme")==="dark"?"light":"dark";r.setAttribute("data-theme",n);try{localStorage.setItem("wom.theme",n)}catch(e){}};
  function stamp(){localStorage.setItem("wom.lastbackup",String(Date.now()));render()}
  function cleanList(a){
    if(a&&!Array.isArray(a)&&Array.isArray(a.debts))a=a.debts;
    if(!Array.isArray(a))throw 0;
    var out=a.filter(function(x){return x&&typeof x.name==="string"&&typeof x.amount==="number"});
    out.forEach(function(x,i){if(!Array.isArray(x.payments))x.payments=[];x.id=x.id||("r"+Date.now().toString(36)+i);x.phone=x.phone||"";x.note=x.note||"";x.due=x.due||""});
    return out;
  }
  function restore(text){
    try{var a=cleanList(JSON.parse(text));
      if(!confirm("Replace the records on this phone with "+a.length+" record"+(a.length===1?"":"s")+" from the backup?"))return;
      debts=a;save();animate=true;render();toast("Backup restored")}catch(e){toast("That backup is not valid")}
  }
  function backupFile(){
    var name="who-owes-me-backup-"+new Date().toISOString().slice(0,10)+".json";
    var blob=new Blob([JSON.stringify({app:"whoowesme",version:2,exported:new Date().toISOString(),debts:debts})],{type:"application/json"});
    var a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();a.remove();
    stamp();toast("Backup file saved");
  }
  $("fileOut").onclick=backupFile;
  $("nudge").onclick=backupFile;
  $("fileInBtn").onclick=function(){$("fileIn").click()};
  $("fileIn").onchange=function(){var f=this.files&&this.files[0];if(!f)return;var r=new FileReader();r.onload=function(){restore(String(r.result))};r.readAsText(f);this.value=""};
  $("exportBtn").onclick=function(){
    var txt=JSON.stringify(debts);
    if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(txt).then(function(){stamp();toast("Backup copied")},function(){prompt("Copy this backup:",txt)})}
    else prompt("Copy this backup:",txt)};
  $("importBtn").onclick=function(){var t=prompt("Paste your backup here:");if(t)restore(t)};
  $("insBtn").onclick=openInsights;
  $("q").oninput=function(){query=this.value;animate=false;render()};
  $("sortBtn").onclick=function(){var k=Object.keys(SORTS);sortBy=k[(k.indexOf(sortBy)+1)%k.length];animate=true;render()};

  load();bioCheck();
  if(getPin())unlockFlow();else setupPin();
  if("serviceWorker"in navigator)window.addEventListener("load",function(){navigator.serviceWorker.register("sw.js").catch(function(){})});
})();
