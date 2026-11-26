(function(){
  var KEY="whoowesme.v1", debts=[], filter="open";
  var $=function(id){return document.getElementById(id)};
  function load(){try{debts=JSON.parse(localStorage.getItem(KEY))||[]}catch(e){debts=[]}}
  function save(){try{localStorage.setItem(KEY,JSON.stringify(debts))}catch(e){toast("Could not save on this browser")}}
  function naira(n){return "₦"+Math.round(n).toLocaleString("en-NG")}
  function bal(d){return Math.max(0,d.amount-d.payments.reduce(function(s,p){return s+p.amt},0))}
  function today(){var d=new Date();d.setHours(0,0,0,0);return d}
  function isLate(d){return bal(d)>0&&d.due&&new Date(d.due+"T00:00:00")<today()}
  function fmtDate(s){return new Date(s+"T00:00:00").toLocaleDateString("en-GB",{day:"numeric",month:"short",year:"numeric"})}
  function el(tag,cls,text){var e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e}
  function toast(m){var t=$("toast");t.textContent=m;t.classList.add("show");setTimeout(function(){t.classList.remove("show")},2200)}
  function waNumber(p){var n=(p||"").replace(/\D/g,"");if(!n)return"";if(n.indexOf("234")===0)return n;if(n[0]==="0")return"234"+n.slice(1);if(n.length===10)return"234"+n;return n}

  function render(){
    var open=debts.filter(function(d){return bal(d)>0});
    $("total").textContent=naira(open.reduce(function(s,d){return s+bal(d)},0));
    $("people").textContent=open.length;
    $("overdue").textContent=debts.filter(isLate).length;
    var rows=debts.filter(function(d){return filter==="open"?bal(d)>0:filter==="overdue"?isLate(d):bal(d)===0});
    rows.sort(function(a,b){return (a.due||"9999").localeCompare(b.due||"9999")});
    var ul=$("list");ul.innerHTML="";
    rows.forEach(function(d){
      var li=el("li","item");li.tabIndex=0;
      li.appendChild(el("div","av",(d.name.trim()[0]||"?").toUpperCase()));
      var w=el("div","who");w.appendChild(el("b",null,d.name));
      w.appendChild(el("span",null,isLate(d)?"Overdue since "+fmtDate(d.due):d.due&&bal(d)>0?"Due "+fmtDate(d.due):(d.note||"No due date")));
      li.appendChild(w);
      li.appendChild(el("div","amt "+(bal(d)===0?"ok":isLate(d)?"late":""),bal(d)===0?"Paid":naira(bal(d))));
      li.onclick=function(){openDetail(d.id)};
      li.onkeydown=function(e){if(e.key==="Enter")openDetail(d.id)};
      ul.appendChild(li);
    });
    var em=$("empty");em.hidden=rows.length>0;
    em.textContent=filter==="open"?"Nobody owes you yet. Tap + to add the first record.":filter==="overdue"?"Nothing overdue. Well done.":"No fully paid records yet.";
  }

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
        save();render();close();toast("Saved")};
      b.appendChild(s);
    });
  }

  function message(d,tone){
    var what=d.note?" for "+d.note:"";var amt=naira(bal(d));
    if(tone==="firm")return "Good day "+d.name+". This is a reminder that "+amt+what+" is still outstanding"+(d.due?" and was due on "+fmtDate(d.due):"")+". Please settle it today and send me the confirmation. Thank you.";
    return "Hello "+d.name+", hope you are doing well. Just a friendly reminder about the "+amt+" balance"+what+(d.due?" (due "+fmtDate(d.due)+")":"")+". Please let me know when you can settle it. Thank you!";
  }
  function remind(d,tone){
    var num=waNumber(d.phone);
    window.open("https://wa.me/"+num+"?text="+encodeURIComponent(message(d,tone)),"_blank");
  }

  function openDetail(id){
    var d=debts.find(function(x){return x.id===id});if(!d)return;
    sheet(function(b){
      b.appendChild(el("h2",null,d.name));
      b.appendChild(el("p","sub",(bal(d)>0?naira(bal(d))+" left of "+naira(d.amount):"Fully paid ("+naira(d.amount)+")")+(d.note?" · "+d.note:"")));
      if(bal(d)>0){
        var g=el("button","btn wa block","Send a friendly reminder");g.onclick=function(){remind(d,"gentle")};b.appendChild(g);
        var f=el("button","btn alt block","Send a firmer reminder");f.onclick=function(){remind(d,"firm")};b.appendChild(f);
        b.appendChild(el("label",null,"Record a payment (₦)"));
        var row=el("div","pay");var pi=el("input");pi.type="number";pi.inputMode="decimal";pi.placeholder="Amount received";
        var pb=el("button","btn","Add");pb.onclick=function(){
          var v=parseFloat(pi.value);if(!(v>0)){toast("Enter the amount received");return}
          d.payments.push({amt:Math.min(v,bal(d)),date:new Date().toISOString().slice(0,10)});save();render();openDetail(id);toast("Payment recorded")};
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

  document.querySelectorAll(".tab").forEach(function(t){t.onclick=function(){
    document.querySelectorAll(".tab").forEach(function(o){o.classList.remove("on")});t.classList.add("on");filter=t.dataset.f;render()}});
  $("addBtn").onclick=function(){openForm()};
  $("exportBtn").onclick=function(){
    var txt=JSON.stringify(debts);
    if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(txt).then(function(){toast("Backup copied")},function(){prompt("Copy this backup:",txt)})}
    else prompt("Copy this backup:",txt)};
  $("importBtn").onclick=function(){
    var t=prompt("Paste your backup here:");if(!t)return;
    try{var a=JSON.parse(t);if(!Array.isArray(a))throw 0;debts=a;save();render();toast("Backup restored")}catch(e){toast("That backup is not valid")}};

  load();render();
  if("serviceWorker"in navigator)window.addEventListener("load",function(){navigator.serviceWorker.register("sw.js").catch(function(){})});
})();
