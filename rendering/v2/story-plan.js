"use strict";

// Script parsing never calls a remote service. Store edits as directions, not frames.
(() => {
  const themes = [
    ["ink","잉크 일러스트","#192435","#fff1ce","#e74936","#ffbd41","#298f92","#3e6193"],
    ["watercolor","수채화","#25455b","#fff4db","#ce5740","#edaf4c","#5cafa6","#708cb4"],
    ["shadow","그림자극","#151329","#f6b46a","#ff8540","#ffe8ac","#58506e","#763c57"],
    ["blueprint","청사진","#cdf4ff","#062249","#39dbff","#ffc45b","#1fa4cb","#315f9e"],
    ["pixel","픽셀 아트","#161330","#fcebc1","#ff507e","#ffcf4d","#40e4c1","#716ae8"],
    ["chalk","분필화","#fbf4d8","#113d36","#ff9783","#ffe079","#72dfc7","#9bceff"],
    ["flat","소프트 플랫","#2d2854","#fff3ec","#ff7056","#ffce58","#23b89b","#8282ed"],
    ["engraving","빈티지 판화","#3b291d","#f2ddb2","#a73125","#cca753","#71837e","#886456"]
  ].map(([id,name,ink,paper,accent,gold,teal,secondary]) => ({id,name,ink,paper,accent,gold,teal,secondary}));
  const places = {
    port:"항구", sea:"바다", mountain:"산", forest:"숲", village:"시골 마을", city:"도시",
    street:"거리", rail:"철길", room:"방", office:"사무실", lab:"연구실", library:"도서관",
    school:"학교", market:"시장", palace:"궁궐", desert:"사막", space:"우주", sky:"하늘",
    field:"들판", river:"강", abstract:"그래픽"
  };
  const names = {
    person:"사람",cat:"고양이",dog:"강아지",bird:"새",whale:"고래",fish:"물고기",horse:"말",rabbit:"토끼",bear:"곰",
    ship:"배",train:"기차",car:"자동차",plane:"비행기",rocket:"로켓",planet:"행성",earth:"지구",sun:"태양",moon:"달",star:"별",
    tree:"나무",flower:"꽃",lighthouse:"등대",house:"집",castle:"성",robot:"로봇",computer:"컴퓨터",phone:"스마트폰",
    bulb:"전구",camera:"카메라",clock:"시계",book:"책",paper:"문서",letter:"편지",map:"지도",key:"열쇠",box:"상자",
    bag:"가방",coin:"동전",money:"지폐",chart:"그래프",coffee:"커피",bread:"빵",apple:"사과",cup:"잔",umbrella:"우산",
    bicycle:"자전거",factory:"공장",telescope:"망원경",cloud:"구름",balloon:"열기구",mountain:"산봉우리",bridge:"다리",
    station:"기차역",bus:"버스",truck:"트럭",school:"학교",server:"서버",chip:"반도체",microscope:"현미경",
    leaf:"나뭇잎", heart:"마음",globe:"지구본"
  };
  const actions = {idle:"머물기",walk:"걷기",run:"달리기",jump:"뛰어오르기",wave:"손 흔들기",point:"가리키기",
    read:"읽기",write:"글쓰기",sit:"앉기",sleep:"잠들기",open:"열기",fall:"내려오기",fly:"날기",drive:"이동하기",
    sail:"항해하기",rise:"떠오르기",talk:"대화하기",carry:"들고 가기",work:"작업하기",meet:"다가가기",eat:"먹기",grow:"자라기"};
  const locations = [
    ["library",/도서관|서점|서재|책장|library/i],["lab",/과학실|연구소|실험실|연구실|현미경|laboratory/i],
    ["school",/교실|학교|교정에|강의실|유치원|캠퍼스|\bschool\b|classroom/i],
    ["office",/사무실|회의실|데이터\s*센터|서버실|회사에서|사무소|업무실|은행에|office/i],
    ["palace",/궁궐|궁전|고궁|왕궁|궁정|경복궁|성곽|성벽|조선(?!소|업|사|식)|한양|palace/i],
    ["market",/전통시장|재래시장|시장통|(?<![가-힣])시장에|상점|가게|장터|골목시장|(?<!스)마트|bazaar/i],
    ["room",/거실|침실|부엌|주방|식탁|창가|카페|작업실|책상|집 안|방 안|(?<![가-힣])방(?:에|으로)|집에서|소파|bedroom|kitchen|indoors/i],
    ["port",/항구|포구|부두|선착장|해안|바닷가|바닷마을|방파제|등대|항만|harbou?r|\bport\b|lighthouse/i],
    ["rail",/철길|철도|선로|간이역|기차역|승강장|플랫폼에|기찻길|railway|\bstation\b/i],
    ["river",/강물|강변|(?<![가-힣])강가|(?<![가-힣])강(?:을|에|으로|변|가|이|은|물|\s*위)|(?:낙동|금|한|두만|압록|섬진|대동)강|호수|개울|냇가|시냇물|운하|연못|river|lake\b/i],
    ["sea",/바다|해변|파도|바닷속|앞바다|대양|해협|섬에|수평선|해저|ocean|\bsea\b|beach/i],
    ["desert",/사막|모래 언덕|사하라|desert/i],["forest",/숲|밀림|정글|수풀|삼림|forest|woods\b/i],
    ["mountain",/설산|(?<![가-힣])산길|(?<![가-힣])산속|산꼭대기|산맥|산등성|(?<![가-힣])산(?:에|을|으로|이|은|\s*위|\s*정상)|산봉우리|계곡|절벽|정상에|mountain|valley/i],
    ["village",/시골|마을|농촌|고향|동네|village/i],["street",/(?<![가-힣])도로(?!시)|(?<![가-힣])거리(에서|를|로|에|엔|의|에는|$)|광장|횡단보도|골목|정류장|고속도로|street|road/i],
    ["city",/도시|도심|빌딩|서울|부산|뉴욕|도쿄|아파트|스카이라인|city|downtown/i],
    ["space",/우주|태양계|은하|화성|목성|토성|행성|달 표면|공전|태양 주위|space\b|orbit|galaxy/i],
    ["field",/들판|풀밭|평원|논밭|농장|꽃밭|정원|공원|운동장|초원|들녘|잔디|garden|park\b|grassland/i],
    ["sky",/하늘(?!색|빛)|구름 위|상공|창공|공중|sky\b/i]
  ];
  const roles = [
    ["astronaut",/우주인|우주비행사|astronaut/i],["scientist",/과학자|연구원|연구자|박사|의사(?!결정|\s+결정|소통)|실험자|scientist/i],
    ["king",/임금님|임금(?=의|께|은|이)(?!\S*\s*(?:올|내|인상|삭감))|국왕|세종(?!시)|여왕|황제|왕자|대왕|(^|\s)왕(?=이|은|의|께|과|을|\s|$)|\bking\b/i],
    ["sailor",/선원|선장|어부|뱃사공|항해사|sailor|captain/i],["merchant",/(?<![가-힣])상인|장사꾼|가게 주인|merchant/i],
    ["farmer",/농부|농민|farmer/i],["detective",/형사|탐정|수사관|detective/i],
    ["grandmother",/할머니|할머님|조모님|grandmother/i],["elder",/할아버지|노인|어르신|elder/i],["student",/학생|친구들|대학생|student/i],
    ["girl",/소녀|여자아이|여자애|여아|손녀|girl\b/i],
    ["child",/소년|꼬마|어린이|아기|(^|\s)아이(?!디어|폰|콘|템|스|디|돌)|child|kid\b|boy\b/i],
    ["woman",/여성|여자|어머니|엄마|누나|언니|아내|woman|mother/i],["man",/남성|남자|아버지|아빠|아들|남편|\bman\b|father/i],
    ["worker",/노동자|직원|회사원|엔지니어|기술자|개발자|직장인|기사님|사장님|작업자|worker/i],
    ["person",/사람|친구|이웃|여행자|주인공|작가|손님|시민|교사|선생님|나그네|승객|인간|관객|백성|장군|장수(?=가|는|의|를)|왕비|승무원|조종사|청년|주민|아이들|유저|사용자|소비자|고객|군인|병사|군대|왜군|people|person\b/i]
  ];
  const entities = [
    ["cat",/고양이|야옹|길냥이|\bcat(s)?\b|kitten/i],["dog",/강아지|반려견|진돗개|개 한 마리|멍멍이|\bdog(s)?\b|puppy/i],
    ["bird",/새들|갈매기|참새|독수리|비둘기|제비가|새 한 마리|(^|\s)새(가|는|를|의|도|$)|bird|seagull/i],["fish",/물고기|생선|연어|\bfish/i],
    ["whale",/고래|whale/i],["horse",/말을 타|말 한 필|경주마|군마|말이 달|horse/i],["rabbit",/토끼|rabbit/i],["bear",/곰돌이|북극곰|(^|\s)곰(이|은|한|을|$)|bear\b/i],
    ["ship",/선박|나룻배|범선|여객선|돛단배|(?<![가-힣])어선|증기선|(?<![가-힣])상선|보트|유람선|화물선|항해|(?<![가-힣0-9])배(?:가|를|는|로|에|도|와|의|에서|(?=\s*(?:한|두|세|\d+)\s*척)|$)(?!\s*(?:고프|고파|고팠|고픈|아프|아파|부르|불러|불렀))|\bship(s)?\b|boat/i],
    ["train",/열차|(?<!전)기차(?!역)|기관차|전철|지하철(?!역)|KTX|\btrain\b/i],["bicycle",/자전거|자전차|bicycle|bike\b/i],
    ["truck",/트럭|화물차|truck/i],["bus",/(?<![가-힣])버스|\bbus\b/i],["car",/자동차|승용차|택시|전기차|차량|자가용|(^|\s)차(가|를 타| 한 대)|\bcar(s)?\b|taxi/i],
    ["plane",/항공기|비행기|여객기|airplane|\bplane\b/i],["balloon",/열기구|풍선|balloon/i],
    ["rocket",/로켓|인공위성|우주선|발사체|rocket|spaceship/i],["earth",/지구(?!본|적|력|대)|earth/i],
    ["planet",/행성|화성(?!시)|토성|목성|금성|해왕성|(?<![가-힣])수성(?!구)|planet|saturn|mars\b/i],["sun",/태양(?!계)|햇빛|(?<![가-힣])해가\s*(뜨|뜹|떴|지|떠|진다|집니)|sun\b/i],
    ["moon",/달빛|보름달|초승달|(?<![가-힣0-9])달(?:이|을|은| 표면|까지|에서|로(?!부터)|의|과|$)(?!\s*(?:지나|흘러|걸리|걸린|걸렸|걸립|걸릴|바뀌))|moon/i],["star",/별빛|별자리|별들|(^|\s)별(이|을|은|의|$)|\bstar(s)?\b/i],
    ["leaf",/나뭇잎|단풍잎|잎사귀|낙엽|leaf\b/i],["tree",/나무(?!\s*(?:상자|탁자|문|의자|책상|바닥))|소나무|묘목|새싹|씨앗|식물|tree\b|seed\b/i],
    ["flower",/(?<!불)꽃|장미|튤립|해바라기|flower|bloom/i],["lighthouse",/등대|lighthouse/i],["bridge",/다리를 건|건너는 다리|대교|철교|다리 위|bridge/i],
    ["station",/기차역|간이역|지하철역|철도역|station\b/i],["school",/학교|교실|school\b/i],
    ["house",/오두막|한옥|주택|건물|아파트|부동산|집값|(^|\s)집(을|이|은|에|으로| 앞|$)|house|home\b/i],
    ["castle",/성곽|요새|왕궁|성벽|궁궐|궁전|castle|palace/i],["factory",/공장|공업|생산 시설|factory/i],
    ["robot",/로봇|인공지능|챗봇|로보트|챗지피티|에이전트|\bAI(?![a-z])|GPT|robot/i],
    ["computer",/컴퓨터|PC\b|노트북|모니터|코딩|소프트웨어|프로그램|데이터(?!\s*센터)|인터넷|브라우저|알고리즘|computer|laptop/i],
    ["server",/서버|데이터\s*센터|클라우드|server/i],["chip",/반도체|프로세서|회로|칩|GPU|CPU|chip\b/i],
    ["phone",/휴대폰|스마트폰|전화기|핸드폰|메시지|아이폰|phone/i],["bulb",/전구|아이디어|전등|발명|전기(?!차|관|업)|bulb|idea/i],
    ["camera",/카메라|사진기|촬영|렌즈|camera/i],["clock",/시계|시각(?!화|적|에서)|시간이|시간은|초침|분침|clock/i],
    ["telescope",/망원경|천문대|telescope/i],["microscope",/현미경|microscope/i],
    ["book",/(?<![가-힣])책(?!상|임)|그림책|소설책|소설|도서(?!관)|일기장|노트(?!북)|교과서|book/i],["letter",/편지|답장|봉투|엽서|우편|letter\b/i],
    ["paper",/기록(?:물|지|장|서|을|이|에|으로)|문서|장부|신문|계약서|종이|표 한 장|승차권|자료|증거|사료|논문|영수증|paper\b|document/i],
    ["map",/(?<![가-힣])지도(?!자|록|교|력|하|했)|세계지도|항해지도|항로|경로|노선|(?<![가-힣])약도|지리|map\b/i],["key",/열쇠|자물쇠|비밀번호|암호|\bkey\b/i],
    ["box",/상자|택배|박스|선물|화물|물건|소포|box\b/i],["bag",/가방|배낭|보따리|가죽 가방|bag\b/i],
    ["coin",/동전|금화|코인|주화|은화|coin/i],["money",/지폐|현금|은행|화폐|경제|물가|금리|주가|주식|매출|가격|투자|예산|수익|월급|달러|비용|(^|\s)돈(을|이|은|의|과|으로|$)|money|dollar/i],
    ["chart",/차트|그래프|통계|비율|성장률|매출액|인구|chart|graph/i],
    ["coffee",/커피|아메리카노|라떼|에스프레소|카페인|coffee/i],["bread",/식빵|빵|베이커리|bread/i],
    ["apple",/사과(?!하|했|를 드)|apple/i],["cup",/머그|찻잔|물컵|한 잔|한잔|잔에|cup\b/i],
    ["umbrella",/우산|umbrella/i],["cloud",/구름|cloud\b/i],["heart",/사랑|마음|감정|행복|심장|heart\b/i],["globe",/지구본|globe/i]
  ];
  const gestures = [
    ["jump",/뛰어오|뛰어올|뛰어내|뛰어넘|점프|jump/i],["run",/달려|달리(?:고|는|다|기|며|자|면|던|러)|달렸|달린다|달립니다|뛰었|뛰어|뛰는|run(s|ning)?\b/i],
    ["wave",/손을? 흔|손짓|인사(?:했|를|하|드)|wave[ds]?\b/i],["read",/읽|독서|read/i],["write",/작성|기록(?:했|한다|하였)|적었|적어\s*(?:넣|봅|보|봤)|(?:글|메모|일기|책|이름|시|편지|문장|문서|소설|보고서|논문|답장)(?:을|를)?\s*(?:쓰|썼|씁)|writ/i],
    ["point",/가리키|가리켰|가리킨|가리킵|설명(?:했|하|해|을|합)|point/i],["sleep",/잠들|잤|잠든|잠이\s*들|잠에\s*빠|잠을\s*자|잔다|sleep/i],["sit",/앉|sit(s|ting)?\b/i],
    ["open",/열어|열었|펼쳐|펼쳤|연다|열립니다|open/i],["eat",/마시|마셨|마신다|마십니다|먹|drink|eat/i],
    ["carry",/들고|나르|배달|운반|옮기|옮긴|옮겼|건네|건넸|보내\s*주|carry|deliver/i],
    ["talk",/말했|말합|질문|(?:무엇|무슨|어디|이름|이유|안부).*?(?:묻|물었)|물어보|물어봤|대화|이야기했|대답|talk|speak/i],
    ["meet",/만나|만났|다가가|다가와|모였|접근|meet/i],["grow",/자라|자랐|자란다|자랍|피어|피었|성장|늘어|늘었|증가|커졌|팽창|grow/i],
    ["fall",/떨어|추락|하강|내려(?!다)|감소|줄었|하락|착륙|fall|drop/i],
    ["rise",/(?<![가-힣])해가\s*(뜨|뜹|떴)|떠오|떠올|올라|상승|솟아|발사|이륙|오른다|오르고|올랐|rise|launch/i],
    ["work",/작업|만들|만든|일하|일합|일했|계산(?:했|하|을)|학습(?:했|하|을|합)|학습시|연구(?:했|하|를)|조립|고치|실험(?:했|하|을)|분석(?:했|하|을)|수리(?:했|하|를)|work/i],
    ["fly",/날아|날았|날고|날개를|비행(?!기|사)|fly|flew/i],["sail",/항해|출항|헤엄|노를 젓|sail|swim/i],
    ["walk",/걸어|걷(?!히)|걸었|산책|walk/i],["drive",/이동|건너|건넜|달렸|가로질|가로지|지나(?:가|갔|고|는|며|간|다)|도착|떠나|떠났|떠난|향해|출발|다가오|몰고|탔다|타고|drive|ride|leave/i]
  ];
  const groups = {
    ship:"sea", whale:"sea", fish:"sea", lighthouse:"port", rocket:"space", planet:"space", earth:"space",
    moon:"space", star:"space", plane:"sky", balloon:"sky", train:"rail",station:"rail",
    book:"library",paper:"room",letter:"room",cat:"room",robot:"lab",computer:"office",chip:"lab",
    car:"street",bus:"street",truck:"street",bicycle:"street",coffee:"room",castle:"palace",tree:"forest",
    flower:"field",telescope:"mountain",microscope:"lab",clock:"room",factory:"city",bridge:"river",school:"school",server:"office",phone:"room",bulb:"room",cloud:"sky",sun:"sky",bird:"sky",bread:"room",cup:"room",umbrella:"street",mountain:"mountain"
  };
  const times = {day:"낮",dusk:"해 질 무렵",night:"밤",dawn:"새벽"};
  const weathers = {clear:"맑음",rain:"비",snow:"눈",fog:"안개",storm:"폭풍"};
  const clocks = [["night",/깊은 밤|한밤|지난밤|밤하늘|어젯밤|오늘밤|(?<![가-힣])밤(?!나무|색|송이|톨|맛|[을이]\s*(?:먹|굽|까|익|줍))|자정|야간|어둠|캄캄|night|midnight/i],["dusk",/노을|저녁|황혼|일몰|해 질|해질|석양|해가 지|dusk|sunset/i],
    ["dawn",/일출|새벽|아침|동틀|여명|해돋이|dawn|morning/i],["day",/대낮|(?<![가-힣])낮(?!은|아|았|추|출|춰|다|게)|점심|정오|오후|햇살|daytime/i]];
  const weatherRules = [["clear",/비가?\s*(?:그치|그쳤|그친|오지 않)|맑|개었|걷히|눈이 그친|그친 뒤|sunny/i],["storm",/폭풍|태풍|번개|천둥|폭우|storm/i],
    ["snow",/눈이\s*(내|쌓|온|오)|눈보라|함박눈|눈발|폭설|눈 내|snow/i],["rain",/빗(?:물|줄기|방울|소리|속|발)|(?<![가-힣])비(?:가|를|에(?!해)|는|\s*내|\s*오)|장마|소나기|가랑비|장대비|\brain/i],["fog",/안개|흐릿|fog|mist/i]];
  const colorTerms = [[/빨간|붉은|빨강|빨갛|red\b/i,"#e74c3c"],[/파란|푸른|파랑|blue\b/i,"#3687e8"],[/노란|노랑|황금|yellow\b/i,"#ffbd30"],[/초록|녹색|green\b/i,"#269f73"],[/보라|purple/i,"#9256cc"],[/흰색|흰 |하얀|white\b/i,"#f7f2e2"],[/검은|검정|black\b/i,"#252941"]];
  const first = (rules, line) => rules.find(([,re]) => re.test(line))?.[0];
  const hash = s => Array.from(s).reduce((n,c)=>Math.imul(n^c.codePointAt(0),16777619)>>>0,2166136261);
  const length = s => Array.from(s).length;

  function chunks(line, limit) {
    const out=[];
    let chars=Array.from(line.trim());
    while(chars.length > limit) {
      let n=limit;
      const floor=Math.floor(limit*.55);
      for (const re of [/[,，;:]/,/\s/]) {
        while(n>floor&&!re.test(chars[n-1])) n--;
        if(n>floor) break;
        n=limit;
      }
      // Avoid one orphan word when no clause boundary exists.
      if(chars.length-n<limit*.16 && n===limit) n=Math.ceil(chars.length/2);
      out.push(chars.slice(0,n).join("").trim());
      chars=chars.slice(n);
    }
    out.push(chars.join("").trim());
    return out.filter(Boolean);
  }
  function split(raw) {
    const out=[];
    for (const line of raw.replace(/\r\n?/g,"\n").split("\n")) {
      const parts=line.trim().split(/(?<=[.!?。？！…][”’"」』)]?)\s+|(?<=[!?。？！…][”’"」』)]?|[가-힣]\.[”’"」』)]?)(?=[가-힣A-Z])/u);
      if(parts.length>1 && /^\d+[.]$/.test(parts[0])) parts.splice(0,2,parts[0]+" "+parts[1]);
      for (const part of parts) out.push(...chunks(part,64));
    }
    return out;
  }
  function seconds(text) {
    return Math.round(Math.max(2.8,1.15 + length(text.replace(/\s/g,""))/5.45 + (text.match(/[,，:;…]/g)?.length??0)*.22)*10)/10;
  }

  function findActors(line) {
    const hits=[];
    for(const [rules,person] of [[roles,true],[entities,false]]) {
      for (const [key,pattern] of rules) {
        const m=pattern.exec(line);
        if(!m) continue;
        const kind=person?"person":key;
        const before=line.slice(Math.max(0,m.index-8),m.index);
        if(/없는\s*$/.test(before) || /^(?:이|가|은|는)?\s*없/.test(line.slice(m.index+m[0].length))) continue;
        const color=colorTerms.find(([re])=>re.test(before))?.[1]||null;
        hits.push({kind,detail:person?key:"",color,index:m.index,match:m[0].trim()});
      }
    }
    hits.sort((a,b)=>a.index-b.index);
    const result=hits.filter((actor,i)=>{
      if(actor.kind==="cup"&&hits.some(h=>h.kind==="coffee"))return false;
      if(actor.kind==="person"&&actor.detail==="person"&&hits.some(h=>h.kind==="person"&&h.detail!=="person"))return false;
      return !hits.slice(0,i).some(o=>o.index+o.match.length>actor.index);
    });
    return result;
  }

  function analyze(cut, previous) {
    const text=cut.text.trim(), line=(cut.direction||"").trim() || text;
    const explicit=first(locations,line);
    const seed=hash(line);
    let actors=findActors(line);
    let action=first(gestures,line);
    const pronoun=/^(?:그(?:녀|들)?(?:는|은|가|이|의)|나는|저는|우리는|우리가|내가|제가)(?=\s|$)/.test(line);
    const continuation=pronoun||/^(?:그곳|그때|이어|하지만|그리고|그러자|이후|다시|곧|그러나|잠시)/.test(line);
    const prior=previous?.mode==="scene" ? previous : null;
    const person=prior?.actors.find(a=>a.kind==="person");
    const humanVerb=["walk","talk","wave","point","read","write","carry","eat","sit","sleep"].includes(action);
    const animate=["person","dog","cat","rabbit","bear","robot","horse","bird","fish","whale"];
    const vehicles=["ship","car","bus","truck","train","bicycle","plane","rocket","balloon"];
    const subject=actors.find(a=>animate.includes(a.kind)||vehicles.includes(a.kind));
    const previousSubject=prior?.actors.find(a=>animate.includes(a.kind)||vehicles.includes(a.kind));
    // Omitted subjects are common in Korean. Reuse a compatible character before inventing one.
    const inferPerson=humanVerb && (action!=="point"||/가리키|가리켰|가리킨|가리킵/.test(line)) &&
      !(action==="read"&&actors.some(a=>["server","computer","chip"].includes(a.kind)));
    if(!subject && (humanVerb||action==="work") && previousSubject && animate.includes(previousSubject.kind) && !pronoun) {
      actors.unshift(previousSubject);
    } else if((pronoun&&!actors.some(a=>a.kind==="person"))||(!subject&&inferPerson)) {
      actors.unshift(person??{kind:"person",detail:"person"});
    }
    if(!actors.length && prior?.actors.length && (continuation||action) && (!explicit || prior.place===explicit)) {
      actors=[previousSubject??prior.actors[0]];
    }
    const numbers=[...text.matchAll(/[-+]?\d+(?:,\d{3})*(?:\.\d+)?(?:\s*(?:[천백십]?[조억만]|천|백|십)(?!선|직|원인|들|약|나)(?:\s*\d+(?:,\d{3})*(?:\.\d+)?\s*(?:[천백십]?[조억만]|천|백|십))*)?(?:\s*(?:%p|%|퍼센트|달러|원(?!인|래|리)|명(?!령)|개월|개|배|kg|km|킬로미터|건|점|위|톤|시간|분|초|년|일|월|대|리터|마리))?/gi)].map(m=>m[0]);
    const numeric=numbers.some(n=>/(?:%p?|퍼센트|달러|원|명|억|조)$/i.test(n)) ||
      (numbers.some(n=>!/[년월일]$/.test(n)) && (/통계|가격|매출|감소|성장|늘었|줄었|증가|비용|물가/.test(text)||
      (numbers.length>1&&/에서|부터|비교/.test(text))));
    const role=actors.find(a=>a.kind==="person")?.detail;
    const home={king:"palace",astronaut:"space",scientist:"lab",farmer:"field",worker:"office",student:"school",merchant:"market",sailor:"port"};
    const lead=actors.find(a=>vehicles.includes(a.kind))?.kind || actors.find(a=>groups[a.kind])?.kind;
    const carryLocation=prior && (prior.actors.includes(actors[0]) || (continuation && !subject)
      || (subject && prior.actors.some(a=>a.kind===subject.kind && a.detail===subject.detail)));
    const place=explicit || (carryLocation && prior.place) || (vehicles.includes(lead)&&groups[lead]) ||
      home[role] || groups[lead] || (actors.length ? (["eat","sleep","write","read","sit"].includes(action)?"room":"field") : "abstract");
    if(["drive","run","walk"].includes(action)) {
      if(["ship","whale","fish"].includes(subject?.kind||actors[0]?.kind)) action="sail";
      else if(["bird","plane","rocket","balloon"].includes(subject?.kind||lead)) action="fly";
      else if(vehicles.includes(subject?.kind??lead)) action="drive";
      else if(action==="drive" && actors.some(a=>animate.includes(a.kind))) action="walk";
    }
    const mode= numeric && !cut.direction ? "data" : actors.length||explicit ? "scene" : "type";
    const same=previous && place===previous.place;
    const time=first(clocks,line)??(same?previous.time:place==="space"?"night":"day");
    const weather=first(weatherRules,line)??(same?previous.weather:"clear");
    const season=first([["spring",/봄/],["summer",/여름/],["autumn",/가을|단풍/],["winter",/겨울|눈발/]],line)??(same?previous.season:"summer");
    const nounKinds=actors.map(a=>a.kind);
    if(!action)action=nounKinds.some(k=>["ship","fish","whale"].includes(k))?"sail":
      nounKinds.some(k=>["bird","plane","balloon","rocket"].includes(k))?"fly":
      nounKinds.some(k=>vehicles.includes(k))?"drive":"idle";
    if(/멈춰|멈췄|정지|서 있는|서 있다|가만히|정박/.test(line))action="idle";
    const camera= /클로즈업|확대|가까이/.test(line)?"close":/멀리|전경|넓게/.test(line)?"wide":"normal";
    const scene={seed,place,time,weather,season,action,actors:actors.slice(0,4),mode,numbers,
      reverse:/왼쪽|왼편|서쪽|right to left/i.test(line), camera, text};
    const v=cut.override||{};
    for(const [key,labels] of Object.entries({place:places,time:times,weather:weathers,action:actions,mode:{type:1,data:1,scene:1}})) {
      if(Object.hasOwn(labels,v[key]))scene[key]=v[key];
    }
    if(v.actor==="none") scene.actors=[];
    else if(Object.hasOwn(names,v.actor)){
      const primary=scene.actors.find(a=>a.kind===v.actor)??{kind:v.actor,detail:v.actor==="person"?"person":""};
      scene.actors=[primary,...scene.actors.slice(1).filter(a=>a.kind!==v.actor)];
    }
    scene.manualActor=v.actor;
    scene.manualAction=v.action;
    if(!v.mode&&(v.actor||v.place))scene.mode="scene";
    return scene;
  }

  function create(text) {
    return split(text).map(line=>({text:line,direction:"",override:{},seconds:seconds(line)}));
  }
  function timeline(cuts,rate=1,audioDuration=0) {
    const total=cuts.reduce((n,cut)=>n+cut.seconds,0);
    const frames=Math.round((audioDuration||total/rate)*30);
    const captions=cuts.map(cut=>chunks(cut.text,46));
    let remaining=captions.reduce((n,lines)=>n+Math.max(1,lines.length),0);
    if(frames<remaining)throw new Error("대본에 비해 녹음이 너무 짧아요. 더 긴 녹음 파일을 선택해 주세요.");
    let now=0,weight=0,previous;
    const scenes=cuts.map((cut,i)=>{
      const scene=analyze(cut,previous);
      previous=scene;
      weight+=cut.seconds;
      const lines=captions[i];
      const minFrames=Math.max(1,lines.length);
      remaining-=minFrames;
      const end=Math.min(frames-remaining,Math.max(now+minFrames,Math.round(frames*weight/total)));
      const base=now;
      scene.start=now/30;
      scene.end=end/30;
      scene.index=i;
      const units=lines.reduce((n,l)=>n+length(l),0);
      let sum=0, cursor=base;
      scene.cues=lines.map((line,j)=>{
        const start=cursor/30;
        sum+=length(line);
        cursor=Math.min(end-lines.length+j+1, Math.max(cursor+1,base+Math.round((end-base)*sum/units)));
        return {text:line, start, end:cursor/30};
      });
      now=end;
      return scene;
    });
    return {scenes,duration:frames/30,frames};
  }
  function cueTime(t) {
    const total=Math.round(t*1000);
    return [Math.floor(total/3600000),Math.floor(total/60000)%60,Math.floor(total/1000)%60]
      .map(x=>String(x).padStart(2,"0")).join(":")+","+String(total%1000).padStart(3,"0");
  }
  function srt(scenes) {
    return scenes.flatMap(s=>s.cues).map((v,i)=>[i+1,cueTime(v.start)+" --> "+cueTime(v.end),v.text].join("\r\n")).join("\r\n\r\n")+"\r\n";
  }
  window.storyPlan={themes,names,actions,places,times,weathers,split,analyze,create,timeline,srt,seconds};
})();
