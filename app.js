(function(){
  "use strict";

  /* ============ ДАННЫЕ СОБИРАЮТСЯ ИЗ HTML-РАЗМЕТКИ (#appData) ============ */
  var DTA = document.getElementById("appData");

  function buildPeople(){
    var people = [];
    var sections = DTA.querySelectorAll(".d-people");
    sections.forEach(function(pel){
      var p = {
        id: pel.getAttribute("data-id"),
        name: pel.getAttribute("data-name"),
        short: pel.getAttribute("data-short"),
        emblem: pel.getAttribute("data-emblem"),
        greetings: pel.getAttribute("data-greetings"),
        sections: []
      };
      pel.querySelectorAll(".d-sec").forEach(function(sec){
        var items = [];
        sec.querySelectorAll(".d-items li").forEach(function(li){ items.push(li.textContent.trim()); });
        p.sections.push({
          ico: sec.getAttribute("data-ico"),
          t: sec.getAttribute("data-t"),
          img: sec.getAttribute("data-img"),
          imgAlt: sec.getAttribute("data-imgalt"),
          items: items
        });
      });
      people.push(p);
    });
    return people;
  }
  function buildMatch(){
    var m = [];
    DTA.querySelectorAll("ul.d-match li").forEach(function(li){
      m.push({
        item: li.textContent.trim(),
        target: li.getAttribute("data-target"),
        hint: li.getAttribute("data-hint")
      });
    });
    return m;
  }
  function buildQuiz(selector){
    var list = DTA.querySelectorAll(selector + " li");
    var q = [];
    list.forEach(function(li){
      var qText = li.querySelector("b").textContent.trim();
      var opts = [];
      li.querySelectorAll("span").forEach(function(sp){ opts.push(sp.textContent.trim()); });
      q.push({
        q: qText,
        opts: opts,
        a: parseInt(li.getAttribute("data-a"), 10),
        hint: li.getAttribute("data-hint"),
        reward: li.getAttribute("data-reward")
      });
    });
    return q;
  }
  function buildBadges(){
    var b = [];
    DTA.querySelectorAll("ol.d-badges li").forEach(function(li){
      b.push({
        id: li.getAttribute("data-id"),
        ico: li.getAttribute("data-ico"),
        name: li.textContent.trim()
      });
    });
    return b;
  }

  var PEOPLE = buildPeople();
  var MATCH = buildMatch();
  var QUIZ_UDM = buildQuiz("ol.d-quiz[data-set=quizUdm]");
  var QUIZ_RUS = buildQuiz("ol.d-quiz[data-set=quizRus]");
  var BADGES = buildBadges();
  var QUIZ = QUIZ_UDM;
  var activeQuizName = "Удмурты";

  /* ============ СОСТОЯНИЕ ============ */
  var state = loadState();
  var currentEnc = 0;
  var quizIndex = 0;
  var quizScore = 0;
  var inited = false;
  var welcomeShown = false;
  var navShown = false;

  function loadState(){
    try{
      var raw = localStorage.getItem("udm_elik_state_v2");
      if(raw) return JSON.parse(raw);
    }catch(e){}
    return freshState();
  }
  function freshState(){
    return { name:"", avatar:0, read:[], matchWins:0, quizDone:0, quizTotal:0, badgeUnlock:{visit:false,reg:false,readUdm:false,readRus:false,match:false,quiz:false,done:false}, startDate:new Date().toISOString() };
  }
  function save(){
    try{ localStorage.setItem("udm_elik_state_v2", JSON.stringify(state)); }catch(e){}
    renderProgress(); renderBadges(); renderPath(); renderBanner();
  }
  function unlock(b, quiet){
    if(!state.badgeUnlock[b]){
      state.badgeUnlock[b]=true;
      if(!quiet) elikSay("Ты получил значок: «"+badgeName(b)+"»! "+badgeComment(b), "happy");
    }
  }
  function badgeName(id){ for(var i=0;i<BADGES.length;i++) if(BADGES[i].id===id) return BADGES[i].name; return ""; }
  function badgeComment(id){
    return {visit:"Ты зашёл в зал!", reg:"Теперь твой путь сохранится", readUdm:"Дом, одежда, блюда удмуртов — прочитано!", readRus:"Быт русских — прочитано!", match:"Находилка пройдена", quiz:"Ты ответил в тесте", done:"Ты исследовал весь путь. Так держать!"}[id]||"";
  }
  function callName(){
    return state.name ? state.name : "друг";
  }

  /* ============ ЭЛИК: АВАТАР (SVG-рука) ============ */
  /* Эмоции: wave (машет), happy (радуется), sad (грустит), idle (обычный) */
  function elikHand(){
    return '<svg class="hand-wave" viewBox="0 0 40 44" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">'+
      '<rect x="15" y="14" width="10" height="14" rx="3" fill="#e8c39b"/>'+
      '<rect x="15" y="4" width="2.6" height="14" rx="1.3" fill="#e8c39b"/>'+
      '<rect x="18.6" y="2" width="2.6" height="16" rx="1.3" fill="#e8c39b"/>'+
      '<rect x="22.2" y="4" width="2.6" height="14" rx="1.3" fill="#e8c39b"/>'+
      '<rect x="24.6" y="6" width="2.4" height="12" rx="1.2" fill="#e8c39b"/>'+
      '<path d="M14 17 c-2.5 -1 -3.5 1.5 -2.5 3.5 l3 3 z" fill="#e8c39b"/>'+
      '<path d="M13 27 l4 7 c1 2 4.5 3 6 1 l5 -6 c-1.5 -1 -4 -1.5 -6 -1 z" fill="#c96f4a"/>'+
    '</svg>';
  }
  function elikImage(emotion){
    var src = emotion==="sad" ? "img/elik-sad.png" : "img/elik-happy.png";
    var hand = emotion==="wave" ? elikHand() : "";
    return hand + '<img class="elik-img" src="'+src+'" alt="Элик" draggable="false">';
  }
  function setElikEmotion(emotion, sayText){
    var ava=document.getElementById("elikAva");
    ava.innerHTML = elikImage(emotion);
    if(sayText) document.getElementById("elikSay").textContent = sayText;
    ava.className = "elik-ava";
    void ava.offsetWidth;
    if(emotion==="wave") ava.classList.add("elik-wave");
    if(emotion==="happy") ava.classList.add("elik-happy");
    if(emotion==="sad") ava.classList.add("elik-sad");
  }
  function scrollToElik(){
    // Прокручиваем к самому верху страницы: Элик стоит сразу под шапкой,
    // поэтому его пузырь с подсказкой полностью виден.
    try{ window.scrollTo({top:0, behavior:"smooth"}); }
    catch(e){ window.scrollTo(0, 0); }
  }

  /* ============ ЭЛИК: РЕЧЬ ============ */
  function elikSay(text, emotion){
    emotion = emotion || "idle";
    setElikEmotion(emotion, text);
  }
  function elikIdle(){
    if(!state.name){
      setElikEmotion("wave", "Привет! Я Элик. Зарегистрируйся — так твой путь сохранится, и я буду радовать тебя за успехи!");
    }else{
      setElikEmotion("wave", "Привет, "+state.name+"! Пойдём, покажу тебе быт и культуру Удмуртии.");
    }
  }

  /* ============ НАВИГАЦИЯ ============ */
  var navBtns = document.querySelectorAll(".nav-btn");
  function go(screen){
    // Без регистрации доступен только зал (и приветствие Элика).
    if(screen!=="hall" && !registered()){
      openModal();
      setElikEmotion("idle", "Сначала зарегистрируйся — и все разделы откроются!");
      return;
    }
    document.querySelectorAll(".screen").forEach(function(s){ s.classList.remove("active"); });
    var target = document.getElementById("screen-"+screen);
    if(target) target.classList.add("active");
    navBtns.forEach(function(b){
      b.setAttribute("aria-current", b.getAttribute("data-screen")===screen ? "page" : "false");
    });
    if(screen==="hall" && !welcomeShown){ welcomeShown=true; setTimeout(elikIdle, 150); }
    if(screen==="path"){ renderPath(); setElikEmotion("idle", callName()+", вот твой путь!"); }
    if(screen==="match"){ setElikEmotion("happy", "А сейчас проверим твою наблюдательность! Определи, что принадлежит удмуртам, а что русским."); }
    if(screen==="quiz"){ setElikEmotion("happy", "А теперь проверим твои знания! Выбери свой тест и отвечай."); }
    window.scrollTo({top:0,behavior:"smooth"});
  }
  navBtns.forEach(function(b){ b.addEventListener("click", function(){ go(b.getAttribute("data-screen")); }); });
  document.querySelectorAll("[data-goto]").forEach(function(b){
    b.addEventListener("click", function(){ go(b.getAttribute("data-goto")); });
  });

  /* ============ РЕГИСТРАЦИЯ (модальное окно) ============ */
  function registered(){ return !!state.name; }
  function renderBanner(){
    var nameEl=document.getElementById("regName"), text=document.getElementById("regText"), btn=document.getElementById("regBtn");
    if(registered()){
      nameEl.textContent = state.name;
      text.textContent = "ты зарегистрирован. Элик рад!";
      btn.textContent="Сменить имя";
    }else{
      nameEl.textContent="Гость";
      text.textContent="Элик просит зарегистрироваться, чтобы твой путь сохранился.";
      btn.textContent="Зарегистрироваться";
    }
  }
  var regModal=document.getElementById("regModal"), regForm=document.getElementById("regForm"),
      regInput=document.getElementById("regNameInput"), regError=document.getElementById("regError");
  function openModal(isChange){
    regModal.classList.remove("hidden");
    regError.textContent="";
    regInput.value = isChange ? (state.name||"") : "";
    regInput.focus();
  }
  function closeModal(){
    regModal.classList.add("hidden");
  }
  regModal.addEventListener("click", function(e){ if(e.target===regModal) closeModal(); });
  document.addEventListener("keydown", function(e){ if(e.key==="Escape") closeModal(); });
  regForm.addEventListener("submit", function(e){
    e.preventDefault();
    var v=regInput.value.trim();
    if(!v){
      regError.textContent="Введи имя, чтобы продолжить.";
      regInput.focus();
      return;
    }
    state.name=v;
    closeModal();
    unlock("reg");
    save();
    elikSay("Добро пожаловать, "+v+"! Твой путь сохранится. Пойдём исследовать Удмуртию?", "happy");
  });
  function doRegister(){
    openModal(registered());
  }
  document.getElementById("regBtn").addEventListener("click", doRegister);
  document.getElementById("editProfile").addEventListener("click", doRegister);

  /* ============ ПРОГРЕСС ============ */
  function actionsDone(){
    var a = 0, total = 5;
    if(state.read.indexOf("udmurty")>-1) a++;
    if(state.read.indexOf("russkie")>-1) a++;
    if(state.matchWins>0) a++;
    if(state.quizDone>0) a++;
    if(state.quizTotal>0 && state.quizDone>=state.quizTotal) a++;
    return {done:a, total:total};
  }
  function percent(){
    var d=actionsDone();
    return Math.round(d.done/d.total*100);
  }
  function renderProgress(){
    var p=percent(), fill=document.getElementById("progFill"), num=document.getElementById("progNum"), track=document.getElementById("progTrack");
    fill.style.width=p+"%";
    num.textContent=p+"%";
    track.setAttribute("aria-valuenow",p);
  }

  /* ============ ЗАЛ ============ */
  function renderHall(){
    var g=document.getElementById("peopleGrid");
    g.innerHTML="";
    PEOPLE.forEach(function(p,i){
      var el=document.createElement("button");
      el.className="card people-card";
      el.style.textAlign="left";
      el.innerHTML='<div class="emblem">'+p.emblem+'</div><h3>'+p.name+'</h3><p>'+p.short+'</p>';
      el.addEventListener("click",function(){ currentEnc=i; go("encyc"); renderEnc(); });
      g.appendChild(el);
    });
  }

  /* ============ ЭНЦИКЛОПЕДИЯ ============ */
  function renderDots(){
    var d=document.getElementById("encDots");
    d.innerHTML="";
    PEOPLE.forEach(function(p,i){
      var b=document.createElement("button");
      b.className="dot"+(i===currentEnc?" on":"");
      b.setAttribute("role","tab");
      b.setAttribute("aria-selected", i===currentEnc?"true":"false");
      b.setAttribute("aria-label", p.name);
      b.title=p.name;
      b.addEventListener("click",function(){ currentEnc=i; renderEnc(); });
      d.appendChild(b);
    });
  }
  function renderEnc(){
    var p=PEOPLE[currentEnc];
    document.getElementById("encPrev").disabled=currentEnc===0;
    document.getElementById("encNext").disabled=currentEnc===PEOPLE.length-1;
    var body=document.getElementById("encBody");
    var pool=document.getElementById("encImgPool");
    var sec="";
    p.sections.forEach(function(s,oi){
      var items = s.items.map(function(it){ return '<li><div class="ico">'+s.ico+'</div><div><span>'+it+'</span></div></li>'; }).join("");
      var imgH="";
      if(pool){
        var tpl=pool.content.querySelector('img[data-nation="'+p.id+'"][data-o="'+oi+'"]');
        if(tpl) imgH=tpl.outerHTML;
      }
      sec += '<h3 style="margin-top:18px" data-sec="'+oi+'">'+s.t+'</h3>'+imgH+'<ul class="fact-list">'+items+'</ul>';
    });
    body.innerHTML=
      '<h2 style="display:flex;align-items:center;gap:10px"><span>'+p.emblem+'</span>'+p.name+'</h2>'+
      '<p class="lead">'+p.short+'</p>'+
      '<div class="mother-tongue">'+p.greetings+'</div>'+
      sec;
    renderDots();
    revealRead(p);
  }
  function revealRead(p){
    if(inited && state.read.indexOf(p.id)===-1){
      state.read.push(p.id);
      save();
      if(p.id==="udmurty") unlock("readUdm");
      if(p.id==="russkie") unlock("readRus");
      if(state.read.length>=2){ unlock("done", true); elikSay("Ты прочитал оба народа! Загляни в тест — интересно, что запомнил.", "happy"); }
      else elikSay("Отличная страница, правда? Загляни в другие разделы «"+p.name+"».", "happy");
    }
  }
  document.getElementById("encPrev").addEventListener("click",function(){ if(currentEnc>0){currentEnc--;renderEnc();} });
  document.getElementById("encNext").addEventListener("click",function(){ if(currentEnc<PEOPLE.length-1){currentEnc++;renderEnc();} });

  /* ============ ИГРА ============ */
  var NATIONS = PEOPLE.map(function(p){ return p.name; });
  function renderMatch(){
    var stage=document.getElementById("matchStage");
    stage.innerHTML="";
    document.getElementById("matchMsg").textContent="Для каждого предмета выбери, к какому народу он относится. Можно менять ответы, пока не проверишь.";
    document.getElementById("matchAgain").disabled=true;
    var items=MATCH.slice();
    shuffle(items);
    var f=document.createDocumentFragment();
    items.forEach(function(m){
      var row=document.createElement("div");
      row.className="match-row";
      var it=document.createElement("div");
      it.className="match-item"; it.textContent=m.item;
      var ar=document.createElement("div"); ar.className="match-arrow"; ar.textContent="→";
      var wrap=document.createElement("div");
      var sel=document.createElement("select");
      sel.className="match-target";
      sel.setAttribute("aria-label","Выбери народ для «"+m.item+"»");
      sel.dataset.target=m.target;
      var ph=document.createElement("option"); ph.value=""; ph.textContent="Выбрать народ…"; sel.appendChild(ph);
      NATIONS.forEach(function(n){
        var o=document.createElement("option"); o.value=n; o.textContent=n; sel.appendChild(o);
      });
      sel.addEventListener("change", function(){
        it.style.outline="";
        if(sel.selectedIndex>0){
          sel.classList.add("filled");
          sel.classList.toggle("ok", sel.value===m.target);
          sel.classList.remove("wrong");
        } else {
          sel.classList.remove("filled","ok","wrong");
        }
        checkMatchDone(allSelDone());
      });
      wrap.appendChild(sel);
      var tip=document.createElement("button");
      tip.className="btn btn-soft tip-btn";
      tip.textContent="Подсказка";
      tip.setAttribute("aria-label","Подсказка для «"+m.item+"»");
      tip.addEventListener("click", function(){ setElikEmotion("idle", "Элик: «"+m.hint+"»"); scrollToElik(); });
      wrap.appendChild(tip);
      row.appendChild(it); row.appendChild(ar); row.appendChild(wrap);
      f.appendChild(row);
    });
    stage.appendChild(f);
  }
  function shuffle(a){ for(var i=a.length-1;i>0;i--){ var j=Math.floor(Math.random()*(i+1)); var t=a[i];a[i]=a[j];a[j]=t; } }
  function allSelDone(){
    var sels=document.querySelectorAll("#matchStage .match-target");
    for(var i=0;i<sels.length;i++) if(sels[i].selectedIndex===0) return false;
    return true;
  }
  function checkMatchDone(done){
    if(!done){ document.getElementById("matchMsg").textContent="Ещё не все выбраны. Продолжай!"; return; }
    var sels=document.querySelectorAll("#matchStage .match-target");
    var right=0;
    for(var i=0;i<sels.length;i++) right += sels[i].value===sels[i].dataset.target ? 1 : 0;
    if(right===sels.length){
      state.matchWins=(state.matchWins||0)+1;
      unlock("match");
      save();
      document.getElementById("matchMsg").textContent="Отлично! Все пары верные.";
      document.getElementById("matchAgain").disabled=false;
      setElikEmotion("happy", "Ура! Все пары верные, "+callName()+"!");
    } else {
      for(var j=0;j<sels.length;j++){
        var ok=sels[j].value===sels[j].dataset.target;
        sels[j].classList.toggle("ok", ok);
        sels[j].classList.toggle("wrong", !ok);
      }
      document.getElementById("matchMsg").textContent="Пока верно "+right+" из "+sels.length+". Неверные подкрашены.";
      setElikEmotion("sad", "Не расстраивайся! Посмотри подсказки и попробуй ещё.");
    }
  }
  document.getElementById("matchAgain").addEventListener("click", renderMatch);

  /* ============ ТЕСТ ============ */
  function renderQuiz(){
    var st=document.getElementById("quizStage");
    quizIndex=0; quizScore=0;
    document.getElementById("quizProg").textContent="Выбери тест";
    st.innerHTML='<div class="quiz-q">Какой тест пройдём?</div>'+
      '<div class="grid g2" style="gap:10px;margin-top:6px">'+
      '<button class="btn btn-mustard quiz-pick" data-q="udm">🌾 Тест: Удмурты</button>'+
      '<button class="btn btn-primary quiz-pick" data-q="rus">🪆 Тест: Русские</button>'+
      '</div>'+
      '<p style="color:var(--ink-soft);margin-top:10px">В каждом тесте 10 вопросов. Можешь пройти оба!</p>';
    document.querySelectorAll(".quiz-pick").forEach(function(b){
      b.addEventListener("click", function(){
        QUIZ = b.getAttribute("data-q")==="udm" ? QUIZ_UDM : QUIZ_RUS;
        activeQuizName = b.getAttribute("data-q")==="udm" ? "Удмурты" : "Русские";
        startActiveQuiz();
      });
    });
  }
  function startActiveQuiz(){
    quizIndex=0; quizScore=0;
    document.getElementById("quizProg").textContent="Тест: "+activeQuizName+" — вопрос 1 из "+QUIZ.length;
    drawQuizQuestion();
  }
  function drawQuizQuestion(){
    var st=document.getElementById("quizStage"), q=QUIZ[quizIndex];
    document.getElementById("quizProg").textContent="Тест: "+activeQuizName+" — вопрос "+(quizIndex+1)+" из "+QUIZ.length;
    var html='<div class="quiz-q">'+q.q+'</div>';
    q.opts.forEach(function(o,i){
      html+='<button class="option" data-i="'+i+'">'+o+'</button>';
    });
    html+='<button class="btn btn-soft hint-btn" id="quizHintBtn">🔍 Подсказка Элика</button>';
    html+='<button class="btn btn-soft hint-btn" id="quizPickBtn">← К выбору теста</button>';
    st.innerHTML=html;
    document.querySelectorAll("#quizStage .option").forEach(function(b){
      b.addEventListener("click",function(){ answerQuiz(b,q); });
    });
    document.getElementById("quizHintBtn").addEventListener("click", function(){
      setElikEmotion("idle", "Элик: «"+q.hint+"»");
    });
    document.getElementById("quizPickBtn").addEventListener("click", renderQuiz);
  }
  function answerQuiz(btn,q){
    var i=parseInt(btn.getAttribute("data-i"),10);
    var correct=i===q.a;
    state.quizTotal=(state.quizTotal||0)+1;
    if(correct){
      btn.classList.add("right");
      quizScore++;
      state.quizDone=(state.quizDone||0)+1;
      unlock("quiz");
      save();
      setElikEmotion("happy", "Правильно, "+callName()+"! Это «"+q.reward+"».");
      disableOptions();
      feedback(true);
      afterAnswer();
    } else {
      btn.classList.add("wrong");
      disableOptions();
      save();
      setElikEmotion("sad", "Рядом, но не совсем. Ошибки — это нормально, попробуй ещё. Я подскажу!");
      feedback(false);
      setTimeout(function(){
        document.querySelectorAll("#quizStage .option").forEach(function(b){ b.disabled=false; b.classList.remove("wrong"); });
        setElikEmotion("idle", "Давай попробуем ещё раз. Подсказка: «"+q.hint+"»");
      }, 900);
    }
  }
  function disableOptions(){
    document.querySelectorAll("#quizStage .option").forEach(function(b){ b.disabled=true; });
  }
  function feedback(good){
    var st=document.getElementById("quizStage");
    var fb=document.createElement("p");
    fb.className="quiz-feedback "+(good?"right":"wrong");
    fb.textContent=good?"Верно!":"Хм, попробуй ещё раз — я не сержусь.";
    st.appendChild(fb);
  }
  function afterAnswer(){
    var st=document.getElementById("quizStage");
    var b=document.createElement("button");
    b.className="btn btn-soft"; b.style.marginTop="8px";
    if(quizIndex<QUIZ.length-1){ b.textContent="Следующий вопрос →"; b.addEventListener("click",function(){ quizIndex++; drawQuizQuestion(); }); }
    else { b.textContent="Завершить тест"; b.addEventListener("click", finishQuiz); }
    st.appendChild(b);
  }
  function finishQuiz(){
    var done=quizScore, total=QUIZ.length;
    var pct=total>0?Math.round(done/total*100):0;
    save();
    var st=document.getElementById("quizStage");
    st.innerHTML='<div class="quiz-q">Тест «'+activeQuizName+'» завершён!</div><p style="font-weight:700;color:var(--good)">Ты ответил верно на '+done+' из '+total+'. Это '+pct+'%.</p>'+
      '<div class="grid g2" style="gap:10px;margin-top:6px"><button class="btn btn-primary" id="quizRestart">Пройти ещё раз</button><button class="btn btn-soft" id="quizToPick">К выбору теста</button></div>';
    document.getElementById("quizRestart").addEventListener("click", startActiveQuiz);
    document.getElementById("quizToPick").addEventListener("click", renderQuiz);
    document.getElementById("quizProg").textContent="Готово!";
    if(done>=total){ unlock("done"); setElikEmotion("happy","Ты прошёл тест «"+activeQuizName+"» без ошибок, "+callName()+"! Ты настоящий исследователь!"); }
    else setElikEmotion("happy","Тест «"+activeQuizName+"» пройден! "+pct+"% — хороший результат, можно повторить!");
  }

  /* ============ МОЙ ПУТЬ ============ */
  function renderBadges(){
    var g=document.getElementById("badgeGrid");
    g.innerHTML="";
    BADGES.forEach(function(b){
      var el=document.createElement("div");
      el.className="badge"+(state.badgeUnlock[b.id]?" on":"");
      el.innerHTML='<div class="b-ico">'+b.ico+'</div><div class="b-name">'+b.name+'</div>';
      el.setAttribute("aria-label", b.name + (state.badgeUnlock[b.id]?" — получен":" — ещё не получен"));
      g.appendChild(el);
    });
  }
  function renderPath(){
    document.getElementById("pName").textContent = state.name ? state.name : "Гость";
    document.getElementById("pAva").textContent = "🧑";
    var p=percent();
    var lines=[];
    if(state.read.length>0) lines.push("Прочитано народов: "+state.read.length+" из "+PEOPLE.length);
    if(state.matchWins>0) lines.push("Побед в находилке: "+state.matchWins);
    if(state.quizTotal>0) lines.push("Отвечено вопросов: "+state.quizDone+" из "+state.quizTotal);
    if(!state.name) lines.push("Элик просит зарегистрироваться, чтобы путь сохранился.");
    if(lines.length===0) lines.push("Пока пусто — загляни в зал!");
    if(p>=100) lines.push("Твой путь завершён!");
    document.getElementById("pathLog").innerHTML="<p style='margin:0'>"+lines.join("<br>")+"</p>";
    document.getElementById("pSummary").textContent = p>=100 ? "Полный исследователь!" : (p===0 ? "Начни с зала!" : "Прогресс: "+p+"%. Так держать!");
  }
  document.getElementById("showSourcesBtn").addEventListener("click", function(){
    var d=document.getElementById("sourcesInfo");
    if(d.style.display==="block"){ d.style.display="none"; }
    else {
      d.innerHTML="<strong>Как считаются проценты</strong><br>5 шагов: два народа из энциклопедии, игра, первый ответ теста и полное его прохождение. Повторы очков не добавляют. Данные хранятся только в твоём браузере.";
      d.style.display="block";
    }
  });
  document.getElementById("resetBtn").addEventListener("click", function(){
    if(confirm("Точно начать заново? Прогресс и имя сотрутся.")){
      try{ localStorage.removeItem("udm_elik_state_v2"); }catch(e){}
      state=freshState(); save(); renderMatch(); renderQuiz();
      go("hall");
      setElikEmotion("happy", "Начинаем заново! Ты в зале — с чего начнём на этот раз?");
    }
  });

  /* ============ ИНИЦИАЛИЗАЦИЯ ============ */
  renderHall();
  renderEnc();
  renderMatch();
  renderQuiz();
  renderBadges();
  inited=true;
  renderProgress();
  renderPath();
  renderBanner();
  setElikEmotion("wave", "Привет! Я Элик, твой помощник. "+(state.name?state.name+", рад тебя видеть!":"Зарегистрируйся, и я покажу тебе путь!"));
  if(!state.badgeUnlock.visit){ setTimeout(function(){ unlock("visit", true); save(); }, 600); }

})();