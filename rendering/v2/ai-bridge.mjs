// 에용.zip 롱폼 편집실 · Node.js 24 · 외부 패키지 없음
import {createServer} from "node:http";
import {randomBytes} from "node:crypto";
import {pathToFileURL} from "node:url";
import {stdin,stdout} from "node:process";
import {defaults,planScenes,generateImage} from "./studio-ai-provider.mjs";
import {checkCodex,runCodex} from "./studio-codex-provider.mjs";

const hostname="127.0.0.1", port=43821;
const trusted="https://aeyongzip.github.io";
const site=trusted+"/lab/rendering/v2/story-ai.html";
const acceptedStyles=["ink","watercolor","shadow","blueprint","pixel","chalk","flat","engraving"];

function rejectInput(message="장면 정보의 형식이나 길이를 확인해 주세요.") {
  throw Object.assign(new Error(message),{status:400,public:true});
}
async function readJSON(request) {
  if(!/^application\/json(;|$)/i.test(request.headers["content-type"]||""))rejectInput();
  const buffers=[];
  let length=0;
  for await(const part of request){
    length+=part.length;
    if(length>3500000)rejectInput("전송할 자료가 너무 큽니다.");
    buffers.push(part);
  }
  let data;
  try{data=JSON.parse(Buffer.concat(buffers).toString("utf8"));}catch{rejectInput();}
  if(!data||typeof data!=="object"||Array.isArray(data))rejectInput();
  return data;
}
function checked(s,n,required=false) {
  if(typeof s!=="string"||s.length>n||(required&&!s.trim()))rejectInput();
  return s;
}
export function createBridge({config,code}){
  const isCodex=config?.provider==="codex";
  if((isCodex?typeof config.runCodex!=="function":!config?.apiKey)||!code||code.length<20)throw new Error("연결 설정이 필요합니다.");
  let busy=false;
  const server=createServer(async(req,res)=>{
    const send=(status,data)=>{
      if(res.destroyed||res.writableEnded)return;
      res.writeHead(status,{"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store","X-Content-Type-Options":"nosniff"});
      res.end(JSON.stringify(data));
    };
    if(req.headers.host!==hostname+":"+port||req.headers.origin!==trusted)
      return send(403,{error:"허용된 편집실에서 연결해 주세요."});
    res.setHeader("Access-Control-Allow-Origin",trusted);
    res.setHeader("Vary","Origin");
    if(!["/v1/connect","/v1/plan","/v1/image"].includes(req.url))return send(404,{error:"지원하지 않는 요청입니다."});
    if(req.method==="OPTIONS"){
      res.writeHead(204,{"Access-Control-Allow-Methods":"POST","Access-Control-Allow-Headers":"Content-Type,X-Scene-Code",
        "Access-Control-Allow-Private-Network":"true","Access-Control-Max-Age":"300"});
      return res.end();
    }
    if(req.method!=="POST"||req.headers["x-scene-code"]!==code)
      return send(401,{error:"연결 코드를 다시 확인해 주세요."});
    if(req.url==="/v1/connect")return send(200,{provider:isCodex?"codex":"api",supportsAnimation:!isCodex,textModel:config.textModel,imageModel:config.imageModel});
    if(busy)return send(409,{error:"다른 요청을 처리 중입니다. 끝난 뒤 다시 시도해 주세요."});
    busy=true;
    const controller=new AbortController();
    const timer=setTimeout(()=>controller.abort(),isCodex?600000:300000);
    res.on("close",()=>{if(!res.writableEnded)controller.abort();});
    try{
      const input=await readJSON(req), {style}=input;
      if(input.confirmed!==true||!acceptedStyles.includes(style))rejectInput();
      if(controller.signal.aborted)throw new Error();
      if(req.url==="/v1/plan"){
        if(!Array.isArray(input.lines)||input.lines.length<1||input.lines.length>24)rejectInput();
        const lines=input.lines.map(s=>checked(s,350,true));
        const notes=checked(input.notes,4000);
        const plan=await planScenes({lines,style,notes,signal:controller.signal},config);
        send(200,plan);
      }else{
        const {quality,animated}=input;
        if(isCodex&&animated)rejectInput("Codex 모드에서는 정지 이미지를 생성한 뒤 편집실에서 모션을 입힙니다.");
        if(!["low","medium","high"].includes(quality)||typeof animated!=="boolean")rejectInput();
        const prompt=checked(input.prompt,2000,true),guide=checked(input.guide,2000);
        const reference=checked(input.reference||"",2796204);
        if(reference&&!/^\/9j\/[a-z0-9+/]+=*$/i.test(reference))rejectInput();
        const picture=await generateImage({prompt,style,guide,quality,animated,reference:reference||undefined,signal:controller.signal},config);
        send(200,picture);
      }
    }catch(e){
      let status=Number.isInteger(e.status)&&e.status>=400&&e.status<=599?e.status:502;
      const reasons={400:"모델이나 요청 조건 또는 콘텐츠 정책을 확인해 주세요.",401:"PC에서 API 키를 확인하고 연결 프로그램을 다시 시작하세요.",403:"계정에 모델 사용 권한이 있는지 확인해 주세요.",404:"현재 계정에서 사용할 수 있는 모델인지 확인해 주세요.",429:"사용 한도와 결제 잔액을 확인하고 잠시 후 다시 시도해 주세요."};
      const message=controller.signal.aborted?"시간이 초과됐습니다. 사용 내역을 먼저 확인해 주세요.":
        e.public?e.message:isCodex?"Codex 결과를 처리하지 못했습니다. 이 장면의 내용을 확인해 주세요.":
        reasons[status]||"OpenAI 응답을 처리하지 못했습니다. 연결과 API 사용 내역을 확인해 주세요.";
      // 401 on this loopback endpoint means the pairing code expired.
      send(status===401?502:status,{error:message});
    }finally{clearTimeout(timer);busy=false;}
  });
  server.requestTimeout=30000;
  return server;
}

async function readKey(){
  if(process.env.OPENAI_API_KEY?.trim())return process.env.OPENAI_API_KEY.trim();
  if(!stdin.isTTY)throw new Error("터미널에서 실행하거나 OPENAI_API_KEY 환경 변수를 설정해 주세요.");
  stdout.write("OpenAI API 키를 붙여 넣고 Enter를 누르세요. 입력은 보이지 않으며 파일로 저장하지 않습니다.\n> ");
  stdin.setRawMode(true);stdin.setEncoding("utf8");stdin.resume();
  try{
    return await new Promise((resolve,reject)=>{
      let key="";
      function receive(chars){
        for(const char of chars){
          if(char==="\r"||char==="\n"||char==="\x03"){
            stdin.off("data",receive);
            if(char==="\x03"||key.length<16)reject(new Error("연결을 취소했습니다."));
            else resolve(key);
            return;
          }
          if(char==="\x7f"||char==="\b")key=key.slice(0,-1);
          else if(/[a-zA-Z0-9_.-]/.test(char)&&key.length<1024)key+=char;
        }
      }
      stdin.on("data",receive);
    });
  }finally{stdin.setRawMode(false);stdin.pause();stdout.write("\n");}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  try{
    const api=process.argv[2]==="--api";
    let defaultModel;
    if(!api){
      console.log("Codex의 ChatGPT 로그인과 내장 이미지 생성을 확인하고 있습니다.");
      defaultModel=await checkCodex();
    }
    const config=api?{...defaults,provider:"api",apiKey:await readKey()}:
      {provider:"codex",textModel:"Codex · "+defaultModel,imageModel:"Codex Image",runCodex};
    console.log(api?"OpenAI API 모드 · 사용량에 따라 별도 요금이 부과됩니다.":"Codex 구독 모드 · 요청 시 Codex 사용량이 차감됩니다.");
    const code=randomBytes(16).toString("hex");
    const server=createBridge({config,code});
    server.on("error",()=>{console.error("연결 프로그램이 이미 실행 중인지 확인해 주세요.");process.exitCode=1;});
    server.listen(port,hostname,()=>{
      console.log("\n"+site+"\n편집실의 ‘AI 연결’에 아래 코드를 붙여 넣으세요.\n\n"+code+"\n\n이 코드는 공유하지 마세요. 창을 닫거나 Ctrl+C를 누르면 연결이 끝납니다.");
    });
  }catch(e){
    console.error(e.public?e.message:process.argv[2]==="--api"?"API 키 입력을 취소했거나 터미널을 사용할 수 없습니다.":"Codex 연결을 확인하지 못했습니다. codex login status로 ChatGPT 로그인을 확인하세요.");
    process.exitCode=1;
  }
}
