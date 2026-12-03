(function(){
  var KEY="whoowesme.v1", PINKEY="wom.pin", debts=[], filter="open", animate=true, shownTotal=0, unlocked=false, hiddenAt=0, query="", sortBy="due", toastT=null, hideAmt=(function(){try{return localStorage.getItem("wom.hide")==="1"}catch(e){return false}})();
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
    var box=$("total"),from=shownTotal;shownTotal=to;if(hideAmt){box.textContent="₦ ••••••";return}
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
    $("collMonth").textContent=hideAmt?"₦ ••••":naira(collectedThisMonth());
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
      var w=el("div","who");w.appendChild(el("b",null,d.name));w.appendChild(el("span",null,(d.ack?"✓ Signed · ":"")+(d.note||(isOpen?"Tap to view or edit":"Paid in full"))));
      top.appendChild(w);
      var am=el("div","amt");am.appendChild(el("b",null,isOpen?naira(bal(d)):naira(d.amount)));
      if(part)am.appendChild(el("small",null,"of "+naira(d.amount)));
      top.appendChild(am);li.appendChild(top);
      if(part){var pg=el("div","prog"),pi=el("i");pi.style.width=Math.min(100,Math.round(paidSum(d)/d.amount*100))+"%";pg.appendChild(pi);li.appendChild(pg)}
      var bot=el("div","bot-row");bot.appendChild(el("span","pill "+st.cls,isOpen?st.txt:"Paid "+fmtDate(lastPay(d)||d.due||new Date().toISOString().slice(0,10))));
      if(isOpen){
        var p=el("button","mini-btn","Paid");p.onclick=function(e){e.stopPropagation();if(confirm("Mark "+d.name+" as fully paid ("+naira(bal(d))+")?")){markPaid(d);toast("Moved to Archive")}};
        var r=el("button","mini-btn wa","Remind");r.onclick=function(e){e.stopPropagation();remind(d,message(d,toneFor(d)))};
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
  function park(){var sp=$("settingsPanel");if(sp.parentNode!==$("parking"))$("parking").appendChild(sp)}
  function sheet(build){var b=$("sheetBody");park();b.innerHTML="";build(b);$("overlay").hidden=false}
  function close(){$("overlay").hidden=true;setTimeout(maybeHomeTour,400)}
  $("sheetX").onclick=close;document.querySelector(".grab").onclick=close;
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
        var added=null,amt=parseFloat(a.value);
        if(!n.value.trim()){toast("Enter a name");return}
        if(!(amt>0)){toast("Enter an amount");return}
        if(d&&amt<paidSum(d)&&!confirm("This amount is less than the "+naira(paidSum(d))+" already received, so the record will show as fully paid. Continue?"))return;
        if(d){d.name=n.value.trim();d.phone=p.value.trim();d.amount=amt;d.due=dd.value;d.note=nt.value.trim()}
        else debts.push(added={id:Date.now().toString(36),name:n.value.trim(),phone:p.value.trim(),amount:amt,due:dd.value,note:nt.value.trim(),payments:[],created:new Date().toISOString()});
        save();animate=true;render();close();toast("Saved");if(added)setTimeout(function(){offerAgreement(added)},400)};
      b.appendChild(s);
    });
  }
  function lateDays(d){return isLate(d)?-daysTo(d):0}
  function toneFor(d){var n=lateDays(d);return n>14?"final":n>0?"firm":"gentle"}
  function message(d,tone){
    var what=d.note?" for "+d.note:"",amt=naira(bal(d)),me=getMe(),sign=me&&me.n?"\n\n"+me.n:"",n=lateDays(d);
    var due=d.due?fmtDate(d.due):"";
    if(tone==="final")return "FINAL NOTICE.\n\n"+d.name+", your debt of "+amt+what+(due?(n>0?" was due on "+due+" and is now "+n+" day"+(n===1?"":"s")+" overdue":" is due on "+due+" and must be paid"):" is overdue")+". Despite my earlier reminders, it is still unpaid.\n\nYou must pay the full amount within 48 hours of this message and send me proof of payment. If you do not, I will begin lawful recovery without further notice: a formal demand through a lawyer, then court proceedings, relying on all my records of this debt"+(d.ack?" and on the acknowledgment you signed (reference "+d.ack.id+")":"")+". You may also be made to pay the costs of recovery.\n\nPay today and this ends here."+sign;
    if(tone==="firm")return "Good day "+d.name+".\n\nThis is a serious reminder. Your debt of "+amt+what+(due?(n?" was due on "+due+" and is "+n+" day"+(n===1?"":"s")+" overdue":" is due on "+due):" is outstanding")+".\n\nI expect full payment within 3 days. If I do not hear from you today with a firm payment date, I will have to take the next steps to recover it. Please do the right thing and settle it now."+sign;
    return "Hello "+d.name+", hope you are doing well. Just a friendly reminder about the "+amt+" balance"+what+(due?" (due "+due+")":"")+". Please let me know when you can settle it. Thank you!"+sign;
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
      var eb=el("button","btn alt block edit-btn","✎  Edit name, amount, date or note");eb.onclick=function(){openForm(d)};b.appendChild(eb);proofBlock(b,d);
      if(d.payments.length&&bal(d)>0){var pg=el("div","prog"),pi=el("i");pi.style.width=Math.min(100,Math.round(paidSum(d)/d.amount*100))+"%";pg.appendChild(pi);b.appendChild(pg)}
      if(bal(d)>0){
        b.appendChild(el("label",null,"Message to send (you can edit it)"));
        var tone=toneFor(d),seg=el("div","seg"),ta=el("textarea"),btns={};ta.rows=7;ta.value=message(d,tone);
        [["gentle","Friendly"],["firm","Firm"],["final","Final notice"]].forEach(function(x){
          var bt=el("button",tone===x[0]?"on":"",x[1]);btns[x[0]]=bt;
          bt.onclick=function(){Object.keys(btns).forEach(function(k){btns[k].className=k===x[0]?"on":""});ta.value=message(d,x[0])};seg.appendChild(bt)});
        b.appendChild(seg);b.appendChild(ta);
        var g=el("button","btn wa block","Send on WhatsApp");g.onclick=function(){remind(d,ta.value)};b.appendChild(g);
        var cal=el("button","btn alt block","Remind ME on my phone calendar");cal.onclick=function(){addToCalendar(d)};b.appendChild(cal);
        b.appendChild(el("label",null,"Record a payment (₦)"));
        var row=el("div","pay"),pi2=el("input");pi2.type="number";pi2.inputMode="decimal";pi2.placeholder="Amount received";
        var pb=el("button","btn","Add");pb.onclick=function(){
          var v=parseFloat(pi2.value);if(!(v>0)){toast("Enter the amount received");return}
          var wasOpen=bal(d)>0;d.payments.push({amt:Math.min(v,bal(d)),date:new Date().toISOString().slice(0,10)});save();render();
          if(wasOpen&&bal(d)===0){confetti();close();toast("Fully paid! Moved to Archive")}else{close();toast("Payment recorded · "+naira(bal(d))+" left")}};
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
    setTimeout(function(){tourOnce("detail",[{sel:".edit-btn",t:"Edit",d:"Change the name, amount, date or note here. A wrong payment can be removed further down."},{sel:".proof",t:"Agreement",d:"Ask the debtor to read the terms, tick the boxes and sign. It gives you proof if they do not pay."},{sel:".sheet .seg",t:"Send a reminder",d:"Pick Friendly, Firm or Final notice. You can change the message before you send it on WhatsApp."},{sel:".sheet .pay",t:"Part-payment",d:"Type the amount they paid and tap Add. The record updates and the green bar grows."}])},550);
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
  function openApp(){unlocked=true;setTimeout(maybeHomeTour,1400);showBioBtn(false);$("installBanner").hidden=standalone()||!!lsGet("wom.noinstall");$("lock").hidden=true;document.body.classList.remove("locked");animate=true;render();setTimeout(function(){if(getRec()&&!lsGet("wom.bioasked")&&bioSupported&&!bioId()&&$("overlay").hidden)offerBio()},900)}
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
  function paintBio(){var t=$("bioToggle");t.hidden=false;t.textContent=bioName()+" unlock: "+(bioId()?"On":"Off");showBioBtn(bioShow)}
  function bioCheck(){
    try{if(window.isSecureContext&&window.PublicKeyCredential&&PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable&&navigator.credentials){
      PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable().then(function(ok){bioSupported=!!ok;paintBio()}).catch(function(){})}}catch(e){}
  }
  function enableBio(){
    navigator.credentials.create({publicKey:{challenge:rnd(32),rp:{name:"Who Owes Me"},user:{id:rnd(16),name:"owner",displayName:"Owner"},
      pubKeyCredParams:[{type:"public-key",alg:-7},{type:"public-key",alg:-257}],
      authenticatorSelection:{authenticatorAttachment:"platform",userVerification:"required",residentKey:"discouraged"},timeout:60000,attestation:"none",hints:["client-device"]}})
    .then(function(cred){localStorage.setItem(BIOKEY,toB64(cred.rawId));paintBio();toast("Biometric unlock is on")})
    .catch(function(){bioHelp()});
  }
  function bioHelp(){
    sheet(function(b){
      b.appendChild(el("h2",null,"Face ID did not finish"));
      b.appendChild(el("p","sub","On a website, Face ID and fingerprint work through a passkey. iPhones keep passkeys in iCloud Keychain, so this needs iCloud Keychain switched on. Banking apps can use Face ID directly because they are installed apps. A web app cannot."));
      var ol=el("ol","steps");["Open Settings > your name > iCloud > Passwords and Keychain, and turn Sync on.","Make sure your phone has a passcode and Face ID set up.","Come back and tap Try again."].forEach(function(s){ol.appendChild(el("li",null,s))});b.appendChild(ol);
      b.appendChild(el("div","warn","If it still does not work, keep using your PIN. It is secure and works on every phone."));
      var t=el("button","btn block","Try again");t.onclick=function(){close();enableBio()};
      var k=el("button","btn alt block","Use PIN only");k.onclick=close;
      b.appendChild(t);b.appendChild(k);
    });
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
    else if(!(window.isSecureContext&&window.PublicKeyCredential&&navigator.credentials))bioHelp();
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

  /* ---------- acknowledgment of debt ---------- */
  var ME_KEY="wom.me";
  var PAPER_CSS=".paper{background:#fff;color:#111;font:14px/1.55 Georgia,'Times New Roman',serif;padding:26px 22px;max-width:760px;margin:0 auto}.paper h1{font-size:19px;text-align:center;margin:0 0 4px;letter-spacing:.02em}.paper .ref{text-align:center;color:#555;font-size:12px;margin-bottom:16px}.paper .parties{width:100%;border-collapse:collapse;margin:10px 0 14px;font-size:13px}.paper .parties td,.paper .parties th{border:1px solid #bbb;padding:7px 9px;vertical-align:top;text-align:left}.paper .parties th{width:96px;background:#f3f3f3}.paper ol{padding-left:20px;margin:8px 0}.paper li{margin:8px 0}.paper li b{display:block}.paper .sig{display:flex;gap:18px;flex-wrap:wrap;margin-top:20px}.paper .sigbox{flex:1;min-width:190px;border-top:1px solid #333;padding-top:6px}.paper .sigsvg{width:200px;height:93px;display:block}.paper .wit{min-height:93px;padding-top:60px}.paper .fine{font-size:11px;color:#555;margin-top:16px;border-top:1px solid #ccc;padding-top:8px;word-break:break-all}.paper .disc{font-size:11px;color:#444;margin-top:10px}@media print{body>*:not(#docView){display:none!important}#docView{position:static!important;overflow:visible!important;background:#fff!important}#docView .dbar{display:none!important}}";
  function injectPaperCss(){var s=document.createElement("style");s.textContent=PAPER_CSS;document.head.appendChild(s)}
  function getMe(){try{return JSON.parse(localStorage.getItem(ME_KEY))}catch(e){return null}}
  function meOk(){var m=getMe();return !!(m&&m.n&&m.p&&m.a)}
  function esc(s){return String(s==null?"":s).replace(/[&<>"]/g,function(ch){return {"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;"}[ch]})}
  function stampText(ts){return new Date(ts).toLocaleString("en-GB",{day:"numeric",month:"long",year:"numeric",hour:"2-digit",minute:"2-digit"})}
  function words(n){
    n=Math.round(n);if(n<=0)return "zero";
    var o=["","one","two","three","four","five","six","seven","eight","nine","ten","eleven","twelve","thirteen","fourteen","fifteen","sixteen","seventeen","eighteen","nineteen"],t=["","","twenty","thirty","forty","fifty","sixty","seventy","eighty","ninety"];
    function u(x){var s="";if(x>=100){s+=o[Math.floor(x/100)]+" hundred";x%=100;if(x)s+=" and "}
      if(x>=20){s+=t[Math.floor(x/10)];if(x%10)s+="-"+o[x%10]}else if(x>0)s+=o[x];return s}
    var parts=[];[[1e12,"trillion"],[1e9,"billion"],[1e6,"million"],[1e3,"thousand"]].forEach(function(p){if(n>=p[0]){parts.push(u(Math.floor(n/p[0]))+" "+p[1]);n%=p[0]}});
    if(n>0)parts.push((parts.length&&n<100?"and ":"")+u(n));
    return parts.join(", ");
  }
  function newId(){var a=new Uint8Array(5),s="";crypto.getRandomValues(a);for(var i=0;i<a.length;i++)s+=ALPHA[a[i]%ALPHA.length];return "WOM-"+s}
  function b64u(s){return btoa(unescape(encodeURIComponent(s))).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"")}
  function unb64u(s){s=s.replace(/-/g,"+").replace(/_/g,"/");while(s.length%4)s+="=";return decodeURIComponent(escape(atob(s)))}
  function sha(s){if(window.crypto&&crypto.subtle&&window.TextEncoder)return crypto.subtle.digest("SHA-256",new TextEncoder().encode(s)).then(toHex);return Promise.resolve("unavailable")}
  function hashList(r){return JSON.stringify(["A1",r.id,r.ts,r.c.n,r.c.p,r.c.a,r.d.name,r.d.phone,r.d.address,r.d.work||"",r.d.gn||"",r.d.gp||"",r.d.wit||"",r.d.plan||"",r.t.amount,r.t.orig,r.t.paid,r.t.date||"",r.t.payBy||"",r.t.purpose||"",r.consent,r.sig])}
  function packAck(r){return "ACK1."+b64u(JSON.stringify([r.id,r.ts,r.c.n,r.c.p,r.c.a,r.d.name,r.d.phone,r.d.address,r.d.work||"",r.d.gn||"",r.d.gp||"",r.d.wit||"",r.d.plan||"",r.t.amount,r.t.orig,r.t.paid,r.t.date||"",r.t.payBy||"",r.t.purpose||"",r.consent,r.sig,r.hash]))}
  function unpackAck(code){
    var m=/ACK1\.([A-Za-z0-9_\-]+)/.exec(code);if(!m)throw new Error("no code");var a=JSON.parse(unb64u(m[1]));
    return {v:1,id:a[0],ts:a[1],c:{n:a[2],p:a[3],a:a[4]},d:{name:a[5],phone:a[6],address:a[7],work:a[8],gn:a[9],gp:a[10],wit:a[11],plan:a[12]},t:{amount:a[13],orig:a[14],paid:a[15],date:a[16],payBy:a[17],purpose:a[18]},consent:a[19],sig:a[20],hash:a[21]};
  }

  /* the terms: one source of truth for the form, the document and the file */
  function clauses(r){
    var c=r.c,d=r.d,t=r.t,cn=c.n||"the Creditor",amt=naira(t.amount);
    var basis=t.paid>0?", being the balance outstanding after part-payments totalling "+naira(t.paid)+" on an original sum of "+naira(t.orig):"";
    var what=t.purpose?" for "+t.purpose:" for money, goods or services supplied to me on credit";
    return [
      ["Acknowledgment of debt","I, "+d.name+", acknowledge and confirm that I owe "+cn+" the sum of "+amt+" ("+words(t.amount)+" naira only)"+basis+what+(t.date?", supplied on or about "+fmtDate(t.date):"")+" (the \"Debt\"). The Debt is due and owing, and I do not dispute it."],
      ["Promise to pay","I promise to pay the Debt in full on or before "+(t.payBy?fmtDate(t.payBy):"the date agreed with the Creditor")+(d.plan?", in the following manner: "+d.plan:"")+"."],
      ["Default","If I fail to pay the Debt, or any part of it, on the date it is due, the whole unpaid balance becomes due and payable immediately, without any further notice to me."],
      ["Legal action on default","If I default, I agree that "+cn+" may take lawful steps to recover the Debt, including sending a written demand and starting court proceedings against me. I agree that this document may be filed and relied on in any such proceedings, including under the undefended list or summary judgment procedure, as my written admission of the Debt."],
      ["Evidence","I agree that this document, my details and my signature, whether on paper or in electronic form, are my own admission and may be produced as evidence in any court, tribunal, mediation or settlement process. I confirm that I signed it myself on the date and time shown, and that my electronic signature is valid."],
      ["Intention to be bound","I understand that this document is intended to create legal obligations that bind me. I have had the opportunity to read it fully and to seek independent legal advice before signing. I am signing freely, without pressure, threat or inducement."],
      ["Costs and interest","If court proceedings become necessary, I agree to pay the reasonable costs of recovery and any interest that the court awards against me."],
      ["Part-payments and delay","Any part-payment I make will be credited against the Debt and does not cancel or waive the rest. Any delay or kindness shown by "+cn+" does not waive its rights."],
      ["Courts and law","This document is governed by the laws of the Federal Republic of Nigeria. I agree that any court of competent jurisdiction in Nigeria may hear any dispute about it."],
      ["Contact and notices","I agree that "+cn+" may contact me about the Debt by phone call, SMS, WhatsApp, email or at the address I have given, and that a notice sent to those details is validly given to me. I will tell "+cn+" promptly if any of them change."],
      ["Personal data","I consent to "+cn+" recording and using the details in this document only to keep a record of the Debt, to contact me about it, and for lawful recovery, including sharing them with a lawyer or a court for that purpose, in line with the Nigeria Data Protection Act 2023. My details will not be published. I may ask "+cn+" to correct my details, and withdrawing consent does not cancel the Debt."],
      ["Contact person (guarantor or next of kin)","Any person I name in this document as a guarantor or next of kin is named for contact purposes only. That person is not a party to this document and is not liable for the Debt because of it."],
      ["Accuracy and severability","The details I have given are true. If any part of this document is found to be unenforceable, the rest remains in force."]
    ];
  }

  /* signature pad (strokes are stored as small point lists so the signature can be redrawn and fingerprinted) */
  function sigPad(onchange){
    var cv=el("canvas","sigcv");cv.width=600;cv.height=280;var ctx=cv.getContext("2d"),strokes=[],cur=null;
    ctx.lineWidth=6;ctx.lineCap="round";ctx.lineJoin="round";ctx.strokeStyle="#13213a";
    function pos(e){var r=cv.getBoundingClientRect();return [Math.max(0,Math.min(300,Math.round((e.clientX-r.left)/r.width*300))),Math.max(0,Math.min(140,Math.round((e.clientY-r.top)/r.height*140)))]}
    cv.addEventListener("pointerdown",function(e){e.preventDefault();try{cv.setPointerCapture(e.pointerId)}catch(x){}var p=pos(e);cur=[p[0],p[1]];strokes.push(cur);ctx.beginPath();ctx.moveTo(p[0]*2,p[1]*2);ctx.lineTo(p[0]*2+.1,p[1]*2);ctx.stroke();ctx.beginPath();ctx.moveTo(p[0]*2,p[1]*2);onchange()});
    cv.addEventListener("pointermove",function(e){if(!cur)return;e.preventDefault();var p=pos(e),n=cur.length;if(Math.abs(p[0]-cur[n-2])+Math.abs(p[1]-cur[n-1])<3)return;cur.push(p[0],p[1]);ctx.lineTo(p[0]*2,p[1]*2);ctx.stroke();ctx.beginPath();ctx.moveTo(p[0]*2,p[1]*2)});
    function end(){if(cur){cur=null;onchange()}}
    cv.addEventListener("pointerup",end);cv.addEventListener("pointercancel",end);
    return {el:cv,strokes:function(){return strokes},ok:function(){var n=0;strokes.forEach(function(s){n+=s.length/2});return n>=10},clear:function(){strokes=[];cur=null;ctx.clearRect(0,0,600,280);onchange()}};
  }
  function sigSvg(strokes){
    var s='<svg class="sigsvg" viewBox="0 0 300 140" xmlns="http://www.w3.org/2000/svg"><g fill="none" stroke="#13213a" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round">';
    strokes.forEach(function(st){var d="M"+st[0]+" "+st[1];for(var i=2;i<st.length;i+=2)d+="L"+st[i]+" "+st[i+1];if(st.length===2)d+="l.1 0";s+='<path d="'+d+'"/>'});
    return s+"</g></svg>";
  }

  /* the signed document */
  function docInner(r){
    var h='<h1>ACKNOWLEDGMENT OF DEBT AND REPAYMENT UNDERTAKING</h1><div class="ref">Reference '+esc(r.id)+' &middot; Signed '+esc(stampText(r.ts))+'</div>';
    h+='<table class="parties"><tr><th>Creditor</th><td><b>'+esc(r.c.n)+'</b><br>'+esc(r.c.p)+'<br>'+esc(r.c.a)+'</td></tr><tr><th>Debtor</th><td><b>'+esc(r.d.name)+'</b><br>'+esc(r.d.phone)+'<br>'+esc(r.d.address)+(r.d.work?'<br>Workplace or business: '+esc(r.d.work):'')+'</td></tr>'+((r.d.gn||r.d.gp)?'<tr><th>Contact person</th><td>'+esc(r.d.gn)+' '+esc(r.d.gp)+'<br><i>For contact only; not liable.</i></td></tr>':'')+'</table>';
    h+='<p><b>Amount acknowledged: '+esc(naira(r.t.amount))+'</b> ('+esc(words(r.t.amount))+' naira only)</p><ol>';
    clauses(r).forEach(function(x){h+='<li><b>'+esc(x[0])+'</b>'+esc(x[1])+'</li>'});
    h+='</ol><div class="sig"><div class="sigbox">'+sigSvg(r.sig)+'<div>'+esc(r.d.name)+'<br><small>Debtor, signed '+esc(stampText(r.ts))+'</small></div></div>'+(r.d.wit?'<div class="sigbox"><div class="wit">'+esc(r.d.wit)+'</div><small>Witness (if any)</small></div>':'')+'<div class="sigbox"><div class="wit">'+esc(r.c.n)+'</div><small>Creditor</small></div></div>';
    h+='<div class="fine">Fingerprint (SHA-256) of the signed content: '+esc(r.hash)+'</div><div class="disc">Prepared with the Who Owes Me template tool. It is a self-help document, not legal advice, and Who Owes Me is not a law firm. For large or disputed debts, consult a qualified lawyer.</div>';
    return h;
  }
  function downloadDoc(r){
    var html='<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Acknowledgment '+esc(r.id)+'</title><style>'+PAPER_CSS+'body{margin:0;background:#eee}</style></head><body><div class="paper">'+docInner(r)+'</div></body></html>';
    var a=document.createElement("a");a.href=URL.createObjectURL(new Blob([html],{type:"text/html"}));a.download="acknowledgment-"+r.id+".html";document.body.appendChild(a);a.click();a.remove();
  }
  function copyText(txt,msg){
    if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(txt).then(function(){toast(msg)},function(){prompt("Copy this:",txt)});else prompt("Copy this:",txt);
  }
  function sendBack(r){window.open("https://wa.me/"+waNumber(r.c.p)+"?text="+encodeURIComponent("Hello, I have signed the acknowledgment of debt, reference "+r.id+" ("+naira(r.t.amount)+"). Please paste this code into Who Owes Me to import it:\n\n"+packAck(r)),"_blank")}
  function showDoc(r,role,d){
    var v=$("docView");v.innerHTML="";v.hidden=false;v.scrollTop=0;
    var bar=el("div","dbar");
    var cl=el("button","dbtn","Close");cl.onclick=function(){v.hidden=true};
    var pr=el("button","dbtn gold","Save / Print PDF");pr.onclick=function(){window.print()};
    var dl=el("button","dbtn","Download file");dl.onclick=function(){downloadDoc(r)};
    bar.appendChild(cl);bar.appendChild(pr);bar.appendChild(dl);
    if(role==="creditor"&&d&&d.phone){var w=el("button","dbtn wa","Send copy on WhatsApp");w.onclick=function(){window.open("https://wa.me/"+waNumber(d.phone)+"?text="+encodeURIComponent("Hello "+r.d.name+", here is your signed acknowledgment of debt, reference "+r.id+", for "+naira(r.t.amount)+". Please keep it safe."),"_blank")};bar.appendChild(w)}
    if(role==="debtor"){var sb=el("button","dbtn wa","Send to "+(r.c.n||"creditor")+" on WhatsApp");sb.onclick=function(){sendBack(r)};bar.appendChild(sb);var cc=el("button","dbtn","Copy code");cc.onclick=function(){copyText(packAck(r),"Code copied")};bar.appendChild(cc)}
    v.appendChild(bar);var p=el("div","paper");p.innerHTML=docInner(r);v.appendChild(p);
  }

  /* the form the debtor fills in and signs */
  function chk(parent,text){var l=el("label","chk"),i=el("input");i.type="checkbox";l.appendChild(i);l.appendChild(el("span",null,text));parent.appendChild(l);return i}
  function openAckScreen(m,mode,onSign){
    var s=$("ackScreen");s.innerHTML="";s.hidden=false;s.scrollTop=0;
    var w=el("div","ackwrap");
    var head=el("div","ackhead");
    if(mode==="person"){var x=el("button","dbtn","Cancel");x.onclick=function(){if(confirm("Cancel this acknowledgment? Nothing will be saved.")){s.hidden=true}};head.appendChild(x)}
    head.appendChild(el("b",null,"Acknowledgment of Debt"));w.appendChild(head);
    var card=el("div","ackcard");
    card.appendChild(el("small",null,mode==="person"?"Hand this phone to the person who owes the money":(m.c.n||"The creditor")+" asks you to confirm this debt"));
    card.appendChild(el("b",null,naira(m.t.amount)));
    card.appendChild(el("span",null,words(m.t.amount)+" naira only"));
    card.appendChild(el("p",null,"Owed to "+(m.c.n||"-")+(m.t.purpose?" · "+m.t.purpose:"")));
    w.appendChild(card);
    w.appendChild(el("p","sub","First read the terms. Then fill in your own details, tick the boxes and sign. This is a legal document, so take your time and ask a lawyer for advice if you want to."));
    var f=el("div","ackform");
    var fn=field(f,"Your full name *","text",m.d0.name),ph=field(f,"Your phone number *","tel",m.d0.phone),ad=field(f,"Your home address *","area","","House number, street, town, state"),wk=field(f,"Workplace or business (optional)","text","");
    var gn=field(f,"Contact person: name (optional)","text","","A relative or friend we can reach"),gp=field(f,"Contact person: phone (optional)","tel","");
    var pb=field(f,"I will pay in full by *","date",m.t.due),pl=field(f,"How I will pay, e.g. instalments (optional)","area","");
    var wt=field(f,"Witness name (optional)","text","");
    var preview=function(){return {c:m.c,d:{name:fn.value.trim()||m.d0.name,phone:ph.value,address:ad.value,plan:pl.value.trim()},t:{amount:m.t.amount,orig:m.t.orig,paid:m.t.paid,date:m.t.date,payBy:pb.value,purpose:m.t.purpose}}};
    w.appendChild(el("h3",null,"1. Read the terms you are agreeing to"));
    var tb=el("div","terms");w.appendChild(tb);
    function paintTerms(){tb.innerHTML="";var ol=el("ol");clauses(preview()).forEach(function(x){var li=el("li");li.appendChild(el("b",null,x[0]));li.appendChild(document.createTextNode(x[1]));ol.appendChild(li)});tb.appendChild(ol)}
    paintTerms();
    w.appendChild(el("h3",null,"2. Your details"));w.appendChild(f);
    w.appendChild(el("h3",null,"3. Tick to confirm"));
    var cs=el("div","checks");
    var c1=chk(cs,"I confirm that my details are true and that I owe the amount above.");
    var c2=chk(cs,"I have read and agree to all the terms above, including that this document can be used as evidence and that, if I default, the creditor may take the matter to court.");
    var c3=chk(cs,"I am signing freely, without pressure, threat or inducement.");
    w.appendChild(cs);
    w.appendChild(el("h3",null,"4. Sign with your finger *"));
    var btn=el("button","btn block","Sign and submit");btn.disabled=true;
    var note=el("p","sub","Fields marked * are required. Tick all three boxes and sign to continue.");
    var pad=sigPad(function(){refresh()});
    var box=el("div","sigbox2");box.appendChild(pad.el);w.appendChild(box);
    var clr=el("button","btn alt","Clear signature");clr.onclick=function(){pad.clear()};w.appendChild(clr);
    function refresh(){btn.disabled=!(fn.value.trim()&&ph.value.trim()&&ad.value.trim().length>=6&&pb.value&&c1.checked&&c2.checked&&c3.checked&&pad.ok())}
    [fn,ph,ad,wk,gn,gp,pb,pl,wt,c1,c2,c3].forEach(function(i){i.addEventListener("input",refresh);i.addEventListener("change",refresh)});
    [fn,pb,pl,ph,ad].forEach(function(i){i.addEventListener("input",paintTerms)});
    w.appendChild(note);w.appendChild(btn);
    btn.onclick=function(){
      if(btn.disabled)return;btn.disabled=true;
      var r={v:1,id:m.id,ts:new Date().toISOString(),mode:mode,c:m.c,
        d:{name:fn.value.trim(),phone:ph.value.trim(),address:ad.value.trim(),work:wk.value.trim(),gn:gn.value.trim(),gp:gp.value.trim(),wit:wt.value.trim(),plan:pl.value.trim()},
        t:{amount:m.t.amount,orig:m.t.orig,paid:m.t.paid,date:m.t.date,payBy:pb.value,purpose:m.t.purpose},consent:[1,1,1],sig:pad.strokes()};
      sha(hashList(r)).then(function(hx){r.hash=hx;onSign(r)});
    };
    w.appendChild(el("p","fine","Prepared with the Who Owes Me template tool. It is a self-help document, not legal advice, and Who Owes Me is not a law firm."));
    s.appendChild(w);
    setTimeout(function(){tourOnce("agree",[{sel:".terms",t:"1. Read the terms",d:"Read every line before you agree. It says what happens if the money is not paid."},{sel:".ackform",t:"2. Your details",d:"Type your own name, phone number and address. You can add a contact person too."},{sel:".checks",t:"3. Tick the boxes",d:"Tick all three boxes to show that you understand and agree."},{sel:".sigbox2",t:"4. Sign",d:"Sign with your finger inside the box, then tap Sign and submit."}])},700);
  }
  function debtorDone(r){
    var s=$("ackScreen");s.innerHTML="";s.scrollTop=0;
    var w=el("div","ackwrap done");
    var tick=el("div","bigtick");tick.innerHTML='<svg viewBox="0 0 24 24" width="44" height="44" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';w.appendChild(tick);
    w.appendChild(el("h2",null,"Signed"));
    w.appendChild(el("p","sub","Thank you. Your acknowledgment (reference "+r.id+") is ready. Now send it back to "+(r.c.n||"the creditor")+" and keep a copy for yourself."));
    var a=el("button","btn wa block","Send to "+(r.c.n||"creditor")+" on WhatsApp");a.onclick=function(){sendBack(r)};
    var b=el("button","btn alt block","View and save my copy (PDF)");b.onclick=function(){showDoc(r,"debtor")};
    var c=el("button","btn alt block","Copy the code");c.onclick=function(){copyText(packAck(r),"Code copied")};
    w.appendChild(a);w.appendChild(b);w.appendChild(c);s.appendChild(w);confetti();
  }
  function debtorBoot(){
    var q;try{q=new URLSearchParams(location.search).get("ack")}catch(e){q=null}
    if(!q)return false;
    try{
      var a=JSON.parse(unb64u(q));
      var m={id:a[0],c:{n:a[1],p:a[2],a:a[3]},d0:{name:a[4],phone:a[5]},t:{amount:a[6],orig:a[7],paid:a[8],date:a[9],due:a[10],purpose:a[11]}};
      document.body.classList.add("debtor");openAckScreen(m,"debtor",debtorDone);return true;
    }catch(e){return false}
  }

  /* creditor side */
  function meForm(then){
    var me=getMe()||{};
    sheet(function(b){
      b.appendChild(el("h2",null,"My details (the creditor)"));
      b.appendChild(el("p","sub","You are the person who is owed money. These appear on the agreement so the debtor knows who they owe. The debtor types in their own details when they sign. Saved on this phone only."));
      var n=field(b,"Your name or business name","text",me.n,"e.g. Mama Chidi Provisions"),p=field(b,"Your WhatsApp number","tel",me.p,"e.g. 0803 000 0000"),a=field(b,"Your address","area",me.a,"Shop or home address");
      var s=el("button","btn block","Save");s.onclick=function(){
        if(!n.value.trim()||!p.value.trim()||a.value.trim().length<4){toast("Fill in all three");return}
        localStorage.setItem(ME_KEY,JSON.stringify({n:n.value.trim(),p:p.value.trim(),a:a.value.trim()}));close();toast("Saved");if(then)then();
      };b.appendChild(s);
    });
  }
  function modelFor(d,id){var me=getMe();return {id:id,c:{n:me.n,p:me.p,a:me.a},d0:{name:d.name,phone:d.phone||""},t:{amount:bal(d),orig:d.amount,paid:paidSum(d),date:String(d.created||"").slice(0,10),due:d.due||"",purpose:d.note||""}}}
  function startAck(d){
    if(!meOk()){meForm(function(){startAck(d)});return}
    sheet(function(b){
      b.appendChild(el("h2",null,"Get the agreement signed"));
      b.appendChild(el("p","sub","The debtor confirms the debt, ticks the boxes to agree to the terms, and signs. You get a document you can use as evidence."));
      var a=el("button","btn block","Sign now, in person");a.onclick=function(){
        close();openAckScreen(modelFor(d,newId()),"person",function(r){d.ack=r;delete d.ackReq;save();render();$("ackScreen").hidden=true;toast("Signed and saved");showDoc(r,"creditor",d)});
      };
      var l=el("button","btn alt block","Send a link to sign remotely");l.onclick=function(){sendLink(d)};
      var rt=el("button","btn alt block","Read the terms first");rt.onclick=function(){openTerms(d)};
      b.appendChild(a);b.appendChild(l);b.appendChild(rt);
    });
  }
  function sendLink(d){
    var id=newId(),m=modelFor(d,id);d.ackReq={id:id,ts:new Date().toISOString()};save();
    var payload=b64u(JSON.stringify([id,m.c.n,m.c.p,m.c.a,m.d0.name,m.d0.phone,m.t.amount,m.t.orig,m.t.paid,m.t.date,m.t.due,m.t.purpose]));
    var link=location.href.split("#")[0].split("?")[0]+"?ack="+payload;
    var msg="Hello "+d.name+", please confirm the "+naira(bal(d))+" you owe "+m.c.n+". Open this link, fill in your details and sign. It takes about two minutes, and you will get a copy of the signed document:\n\n"+link;
    sheet(function(b){
      b.appendChild(el("h2",null,"Send the link"));
      b.appendChild(el("p","sub","The debtor opens it on their phone, signs, then sends a code back to you on WhatsApp. Open this record again and tap Import signed code."));
      var ta=el("textarea");ta.rows=4;ta.readOnly=true;ta.value=msg;ta.id="linkBox";b.appendChild(ta);
      var w=el("button","btn wa block","Send on WhatsApp");w.onclick=function(){window.open("https://wa.me/"+waNumber(d.phone)+"?text="+encodeURIComponent(msg),"_blank")};
      var c=el("button","btn alt block","Copy message");c.onclick=function(){copyText(msg,"Copied")};
      var x=el("button","btn alt block","Done");x.onclick=function(){render();close()};
      b.appendChild(w);b.appendChild(c);b.appendChild(x);
    });
  }
  function importAck(d){
    var t=prompt("Paste the signed code the debtor sent you:");if(!t)return;
    var r;try{r=unpackAck(t)}catch(e){toast("That is not a valid code");return}
    if(d.ackReq&&r.id!==d.ackReq.id){toast("This code is for a different request");return}
    sha(hashList(r)).then(function(hx){
      if(hx!==r.hash){toast("This code was changed or is damaged");return}
      d.ack=r;delete d.ackReq;save();render();close();toast("Signed acknowledgment saved");showDoc(r,"creditor",d);
    });
  }
  function proofBlock(b,d){
    var box=el("div","proof");box.appendChild(el("b",null,"✍ Agreement"));
    if(d.ack){
      box.appendChild(el("p",null,"Signed by "+d.ack.d.name+" · "+stampText(d.ack.ts)+" · "+d.ack.id));
      var v=el("button","btn block","View signed agreement");v.onclick=function(){showDoc(d.ack,"creditor",d)};box.appendChild(v);
    }else if(bal(d)>0){
      box.appendChild(el("p",null,"The debtor reads the terms, ticks the boxes and signs. You get a document you can use as evidence if they do not pay."));
      var g=el("button","btn block","Get the agreement signed");g.onclick=function(){startAck(d)};box.appendChild(g);
      if(d.ackReq){var im=el("button","btn alt block","Import signed code (waiting for "+d.name+")");im.onclick=function(){importAck(d)};box.appendChild(im)}
    }else box.appendChild(el("p",null,"No agreement was signed for this record."));
    b.appendChild(box);
  }
  function termsFor(d){
    var me=getMe()||{};
    return {c:{n:me.n||"(your name)",p:me.p||"",a:me.a||""},d:{name:d.name,phone:"",address:"",plan:""},t:{amount:bal(d),orig:d.amount,paid:paidSum(d),date:String(d.created||"").slice(0,10),payBy:d.due||"",purpose:d.note||""}};
  }
  function openTerms(d){
    sheet(function(b){
      b.appendChild(el("h2",null,"The agreement terms"));
      b.appendChild(el("p","sub","This is what the debtor reads and agrees to before signing."));
      var t=el("div","terms"),ol=el("ol");
      clauses(termsFor(d)).forEach(function(x){var li=el("li");li.appendChild(el("b",null,x[0]));li.appendChild(document.createTextNode(x[1]));ol.appendChild(li)});
      t.appendChild(ol);b.appendChild(t);
      var k=el("button","btn block","Back");k.onclick=function(){startAck(d)};b.appendChild(k);
    });
  }
  function offerAgreement(d){
    sheet(function(b){
      b.appendChild(el("h2",null,"Debt saved"));
      b.appendChild(el("p","sub","Want "+d.name+" to sign an agreement now? It gives you proof of the debt if they do not pay."));
      var y=el("button","btn block","Get the agreement signed");y.onclick=function(){startAck(d)};
      var n=el("button","btn alt block","Later");n.onclick=close;
      b.appendChild(y);b.appendChild(n);
    });
  }
  function openUse(){
    sheet(function(b){
      b.appendChild(el("h2",null,"Use it responsibly"));
      b.appendChild(el("p","sub","Who Owes Me helps you keep honest records and ask politely. Please keep to these."));
      var ul=el("ul","steps");
      ["Record only real debts, and only with the person's knowledge.","Remind only the person who owes you. Do not message their family, friends or employer to pressure them.","Stay polite. Never insult or threaten anyone, and never call a person a thief or a fraudster.","Never post debtor names, photos or amounts publicly, such as on WhatsApp status or social media.","Do not visit a home or workplace to intimidate anyone.","If a debt stays unpaid, use lawful steps: a written demand, then a lawyer or the courts.","Collect only the details you need, and keep your phone protected with the PIN.","This app is a record-keeping tool. It is not legal advice, and it is not a law firm."].forEach(function(s){ul.appendChild(el("li",null,s))});
      b.appendChild(ul);var c=el("button","btn block","I understand");c.onclick=close;b.appendChild(c);
    });
  }
  $("meBtn").onclick=function(){meForm()};
  $("useBtn").onclick=openUse;

  /* ---------- guided tour (shows once per area) ---------- */
  var tourActive=false;
  var HOME_STEPS=[
    {sel:".summary",t:"Your total",d:"This shows all the money people still owe you. It updates by itself."},
    {sel:"#eyeBtn",t:"Hide or show",d:"Tap the eye to hide your amounts when people are around. Tap it again to show them."},
    {sel:"#addBtn",t:"Add a debt",d:"Tap the gold + button to write down who owes you and how much."},
    {sel:"#tabs",t:"Your lists",d:"Owing is everyone who owes you. Due soon is money due this week. Overdue is late money. Archive is everything fully paid."},
    {sel:"#find",t:"Search and sort",d:"Find a person fast, or change the order of the list."},
    {sel:"#menuBtn",t:"Menu",d:"Insights, light or dark mode and Settings are in here. Settings has Face ID, backup and the full How to use guide."}
  ];
  function tour(steps,done){
    steps=steps.filter(function(s){var e=document.querySelector(s.sel);return e&&e.getClientRects().length});
    if(!steps.length||tourActive)return false;
    tourActive=true;
    var root=el("div","tour"),spot=el("div","tspot"),card=el("div","tcard"),i=0;
    root.appendChild(spot);root.appendChild(card);document.body.appendChild(root);
    function end(){root.remove();tourActive=false;if(done)done()}
    function next(){i++;if(i>=steps.length)end();else show()}
    function show(){
      var s=steps[i],e=document.querySelector(s.sel);
      if(!e||!e.getClientRects().length){next();return}
      try{e.scrollIntoView({block:"center",behavior:"instant"})}catch(x){try{e.scrollIntoView({block:"center"})}catch(y){}}
      card.innerHTML="";card.style.top="-999px";
      card.appendChild(el("small",null,(i+1)+" of "+steps.length));card.appendChild(el("b",null,s.t));card.appendChild(el("p",null,s.d));
      var row=el("div","trow");
      if(i<steps.length-1){var sk=el("button","tskip","Skip");sk.onclick=end;row.appendChild(sk)}
      var nx=el("button","tnext",i===steps.length-1?"Got it":"Next");nx.onclick=next;row.appendChild(nx);card.appendChild(row);
      var myStep=i;
      (function follow(){
        if(!tourActive||myStep!==i||!root.isConnected)return;
        var r=e.getBoundingClientRect(),pad=6;
        spot.style.left=(r.left-pad)+"px";spot.style.top=(r.top-pad)+"px";spot.style.width=(r.width+pad*2)+"px";spot.style.height=(r.height+pad*2)+"px";
        var ch=card.offsetHeight||160,below=r.bottom+pad+14;
        card.style.top=(below+ch+16<window.innerHeight?below:Math.max(12,r.top-pad-ch-14))+"px";
        requestAnimationFrame(follow);
      })();
    }
    show();return true;
  }
  function tourOnce(key,steps){if(lsGet("wom.tour."+key))return;tour(steps,function(){try{localStorage.setItem("wom.tour."+key,"1")}catch(e){}})}
  function maybeHomeTour(){
    if(lsGet("wom.tour.home")||!unlocked||tourActive)return;
    if(!$("overlay").hidden||!$("ackScreen").hidden||!$("docView").hidden||!$("lock").hidden)return;
    tourOnce("home",HOME_STEPS);
  }
  $("tourBtn").onclick=function(){["home","detail","agree"].forEach(function(k){try{localStorage.removeItem("wom.tour."+k)}catch(e){}});close();setTimeout(maybeHomeTour,600)};

  /* ---------- how to use ---------- */
  var HOWTO=[
    ["Add a debt","Tap the gold + button. Type the person's name, their WhatsApp number, the amount, the date they should pay, and what it was for. Tap Save. After saving, the app asks if you want them to sign an agreement."],
    ["Read your lists","The home page shows the total money people owe you. Owing is everyone who still owes. Due soon is money due in the next 7 days. Overdue is money that is late. Archive keeps everyone who has fully paid."],
    ["Send a reminder","On a person's card, tap Remind. WhatsApp opens with a message already written, and you just press send. For more choices, tap the person and pick Friendly, Firm or Final notice. You can change the words before you send. Final notice is the strongest and is picked for debts more than 14 days late."],
    ["Record a part-payment","Tap the person. Under Record a payment, type the amount they gave you and tap Add. The green bar shows how much is paid. When the full amount is paid, the record moves to Archive. If you typed a wrong payment, tap Remove beside it."],
    ["Mark as paid","If someone pays everything at once, tap Paid on their card. The record moves to Archive. If you did it by mistake, open Archive and tap Reopen."],
    ["Get an agreement signed","Tap the person, then tap Get the agreement signed in the gold Agreement box. Choose Sign now, in person: hand the phone to the debtor. They read the terms, fill in their own details, tick the boxes and sign with a finger. Or choose Send a link: the debtor signs on their own phone and sends a code back to you on WhatsApp. Open the person again and tap Import signed code. A signed agreement shows as Signed on their card, and you can save it as a PDF."],
    ["Edit or delete a record","Tap the person, then tap Edit name, amount, date or note. To delete, tap Delete at the bottom. For a few seconds you will see an Undo button if you deleted by mistake."],
    ["Search and sort","Type in the search box above your list to find someone by name or note. Tap the button beside it to change the order: by due date, amount or name."],
    ["Hide your amounts","Tap the eye beside Total owed to you to hide your total and your collected money. Tap it again to show them."],
    ["Insights","Open the menu at the top right and tap Insights. It shows how much is owed, how much you collected, your overdue money and who owes you most."],
    ["Light and dark mode","Open the menu at the top right and tap Dark mode or Light mode."],
    ["PIN, recovery code and Face ID","Your PIN keeps other people out of the app. When you first make a PIN, the app gives you a recovery code. Write it down. If you forget your PIN, tap Forgot PIN and type the code to make a new one. Your records stay safe. To use Face ID or fingerprint, open Settings and tap Face ID / fingerprint unlock. After 5 wrong tries with Face ID, only the PIN works."],
    ["Back up your records","Your records are only on this phone. Open Settings, tap Save backup file, and keep the file in a safe place such as WhatsApp or Google Drive. On a new phone, tap Restore from file and choose your backup."],
    ["Put the app on your home screen","Open Settings, then How to install this app. It shows the steps for iPhone and Android."]
  ];
  function openHowTo(){
    sheet(function(b){
      b.appendChild(el("h2",null,"How to use"));
      b.appendChild(el("p","sub","Tap a title to read how that feature works."));
      HOWTO.forEach(function(x,i){var d=el("details","how");var s=el("summary",null,x[0]);d.appendChild(s);d.appendChild(el("p",null,x[1]));if(i===0)d.open=true;b.appendChild(d)});
      var k=el("button","btn block","Close");k.onclick=close;b.appendChild(k);
    });
  }
  $("howBtn").onclick=openHowTo;

  /* ---------- wiring ---------- */
  document.querySelectorAll(".tab").forEach(function(t){t.onclick=function(){setFilter(t.dataset.f)}});
  $("addBtn").onclick=function(){openForm()};
  $("themeBtn").onclick=function(){var r=document.documentElement,n=r.getAttribute("data-theme")==="dark"?"light":"dark";r.setAttribute("data-theme",n);try{localStorage.setItem("wom.theme",n)}catch(e){}paintTheme()};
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
  function paintTheme(){$("themeLbl").textContent=document.documentElement.getAttribute("data-theme")==="dark"?"Light mode":"Dark mode"}
  paintTheme();
  function openSettings(){sheet(function(b){b.appendChild(el("h2",null,"Settings"));b.appendChild($("settingsPanel"))})}
  function menuClose(){$("menuPanel").hidden=true;$("menuBtn").setAttribute("aria-expanded","false")}
  $("menuBtn").onclick=function(e){e.stopPropagation();var m=$("menuPanel");m.hidden=!m.hidden;$("menuBtn").setAttribute("aria-expanded",m.hidden?"false":"true")};
  document.addEventListener("click",function(e){var m=$("menuPanel");if(!m.hidden&&!m.contains(e.target))menuClose()});
  $("menuPanel").addEventListener("click",menuClose);
  $("settingsBtn").onclick=openSettings;
  function paintEye(){
    var on='<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>';
    var off='<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17.9 17.9A10.6 10.6 0 0 1 12 19C5.6 19 2 12 2 12a18 18 0 0 1 4.1-5M9.9 5.2A9.7 9.7 0 0 1 12 5c6.4 0 10 7 10 7a18 18 0 0 1-2.2 3.2M1 1l22 22"/><path d="M14.1 14.1a3 3 0 1 1-4.2-4.2"/></svg>';
    $("eyeBtn").innerHTML=hideAmt?off:on;
  }
  $("eyeBtn").onclick=function(){hideAmt=!hideAmt;try{localStorage.setItem("wom.hide",hideAmt?"1":"0")}catch(e){}paintEye();shownTotal=-1;render()};
  paintEye();
  $("insBtn").onclick=openInsights;
  $("q").oninput=function(){query=this.value;animate=false;render()};
  $("sortBtn").onclick=function(){var k=Object.keys(SORTS);sortBy=k[(k.indexOf(sortBy)+1)%k.length];animate=true;render()};

  injectPaperCss();
  if(!debtorBoot()){load();bioCheck();
  if(getPin())unlockFlow();else setupPin();}
  if("serviceWorker"in navigator)window.addEventListener("load",function(){navigator.serviceWorker.register("sw.js").catch(function(){})});
})();
