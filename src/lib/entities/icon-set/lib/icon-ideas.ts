// 업무 용어를 아이콘으로 흔히 그리는 물건으로 잇는 표. "채용"이라는 아이콘은 없지만 사람 더하기와 사원증이 그 뜻으로 쓰인다.
// 왼쪽은 뜻 표(`scripts/sources/meaning/`)가 내는 영어, 오른쪽은 아이콘 이름과 태그에 쓰이는 말이고 잘 맞는 것부터 적는다.

const table = `
product launch|rocket launch,rocket,new releases,campaign,celebration
construction site|construction,engineering,helmet,crane,location on
production work|build,tools,construction,handyman,hammer,factory
parcel delivery|local shipping,truck,package,delivery,inventory
person in charge|assignment ind,person,badge,user check,account circle
access permission|key,lock open,admin panel settings,lock,shield
job role|badge,assignment ind,person,id card,masks
reward|redeem,gift,award,trophy,medal
profit and loss|balance,scale,chart line,calculator,trending up,trending down
standstill|trending flat,minus,pause circle,pause
optimization|tune,speed,settings,adjustments,gauge
quick response|bolt,support agent,shield,flash,notifications active
complaint|sentiment dissatisfied,mood sad,thumb down,report,feedback
recommendation|recommend,thumb up,star,thumbs up
customer loyalty|loyalty,favorite,heart,star,card membership
release deployment|publish,rocket launch,deployed code,cloud upload,upload
system integration|link,hub,sync,integration instructions,plug connected,api
sequence|format list numbered,list numbers,sort,looks one,timeline
delay|hourglass,schedule,clock,alarm,timer
on hold|pause circle,pause,hourglass,pending
cancel|cancel,close,circle x,x
business acquisition|handshake,merge,add business,call merge
business merger|merge,call merge,handshake,join,git merge
contact information|contacts,contact phone,call,mail,address book
refund|currency exchange,receipt refund,undo,payments,cash back
settlement|calculate,calculator,receipt long,payments,receipt
proposal|description,lightbulb,present to all,presentation,file description,edit note
quotation|request quote,receipt,calculator,description
seminar|podium,present to all,presentation,groups,school,chalkboard
mentoring|school,supervisor account,groups,person,handshake
leaving office|logout,door,exit,work off
investor|savings,person,trending up,handshake,coin
loan|account balance,credit score,payments,bank,coin
standing out|star,diamond,person pin,award,sparkles
patent certificate|license,verified,workspace premium,certificate,lightbulb,copyright
trade show|storefront,festival,groups,podium,slideshow
it support|build,handyman,support agent,tools,settings,wrench
starting a business|storefront,rocket launch,rocket,lightbulb,flag
startup|rocket launch,rocket,lightbulb,storefront
responsibility|assignment ind,shield person,handshake,verified user,balance
auction|gavel,hammer,sell,bid landscape
recruitment|person add,user plus,person search,id card,badge,briefcase
workshop meeting|school,groups,presentation,users group,tools
business results|chart bar,bar chart,trending up,trophy,analytics,report
business report|report,file chart,description,analytics,clipboard
digital transformation|devices,cloud,smart toy,robot,sync,transform,cpu
saving money|savings,piggy bank,coin,wallet,money
cost reduction|money off,trending down,savings,piggy bank,price down
business cost|payments,coin,receipt,wallet,money,calculator
risk|warning,alert triangle,gpp maybe,shield alert,crisis alert
danger|dangerous,warning,skull,alert triangle
opportunity door|door open,lightbulb,key,rocket
strength|fitness center,barbell,muscle,shield,thumb up
weakness|thumb down,heart broken,broken image,link off
strategy|chess,route,target,map
goal|target,flag,bullseye,goal
vision telescope|telescope,visibility,eye,binoculars
business mission|flag,rocket,target,mountain
core values|diamond,heart,star,gem
budget|wallet,calculator,account balance wallet,coin,chart pie
revenue|trending up,payments,coin,cash,chart line
profit|trending up,coin,cash,money bag,payments
financial loss|trending down,money off,chart down
investment|trending up,savings,coin,chart line,candlestick,plant
venture capital|handshake,money bag,rocket,coin
growth|trending up,plant,chart line,rocket,monitoring,arrow up
falling|trending down,arrow down,south
rising|trending up,arrow up,north
decrease|trending down,arrow down,minus,remove
market|storefront,store,chart line,shopping cart
market share|chart pie,pie chart,donut
competition|trophy,swords,podium,flag
customer|person,support agent,user,groups,face
happy customer|sentiment satisfied,mood smile,thumb up,star,smiley
client|person,briefcase,user,handshake
partnership|handshake,link,join,puzzle
collaboration|groups,handshake,users,diversity,puzzle
contract|contract,signature,file signature,description,handshake
negotiation|handshake,forum,messages,balance
agreement|handshake,check,thumb up,contract
meeting|groups,meeting room,users,forum,presentation
minutes of meeting|notes,clipboard,description,edit note
approval|approval,stamp,check circle,verified,order approve
rejection|cancel,thumb down,close,circle x
document review|find in page,file search,preview,rate review
feedback|feedback,rate review,message,chat,forum
calendar|calendar
deadline|alarm,hourglass,timer,calendar clock,event busy
milestone|flag,milestone,signpost,timeline
roadmap|route,map,road,timeline,signpost
planning|checklist,clipboard,calendar,list check,edit note
implementation|play,rocket launch,settings,rocket
performance evaluation|star,grade,checklist,clipboard check,rate review
improvement|trending up,upgrade,auto fix,tools,arrow up
innovation|lightbulb,bulb,rocket,sparkles
light bulb idea|lightbulb,bulb
problem|error,alert circle,help,warning,bug
solution puzzle|puzzle,extension,lightbulb,key,check circle
root cause|search,account tree,zoom,binary tree,help
outcome|flag,check circle,trophy,chart bar
data analysis|analytics,chart bar,monitoring,query stats,insights
statistics chart|bar chart,chart bar,analytics,chart pie
chart|bar chart,chart bar,chart line,pie chart
research|search,science,microscope,travel explore,flask
survey form|assignment,checklist,clipboard list,forms,poll
interview|mic,forum,record voice over,microphone,messages
presentation|presentation,co present,slideshow,projector
education|school,book,graduation cap,menu book
employee training|school,model training,presentation,book
new employee|person add,user plus,badge,id card
talent|star,person,diamond,award,military tech
human resources|groups,badge,person,manage accounts,id card
team|groups,users,group,diversity
organization chart|account tree,hierarchy,sitemap,org chart,schema
teamwork|groups,handshake,puzzle,users
leadership|crown,flag,person,star
employee|badge,person,user,id card
employee benefits|redeem,gift,favorite,health,heart
salary|payments,cash,wallet,coin
paid vacation|beach access,umbrella,palm,luggage,sun
business trip|flight,plane,luggage,briefcase,train
work from home|home work,home,laptop,house
overtime|nightlight,moon,schedule,clock,bedtime
going to work|directions walk,commute,briefcase,train
leaving work|logout,door,exit,directions run
efficiency|bolt,speed,gauge,rocket,timer
automation|robot,smart toy,settings,autorenew,gear
productivity|speed,task,bolt,checklist,rocket
quality|verified,star,award,workspace premium,diamond
quality control|verified,fact check,clipboard check,checklist
safety|shield,health and safety,helmet,security
workplace safety|helmet,engineering,shield,construction,health and safety
security|security,lock,shield
data privacy|lock,fingerprint,privacy tip,shield lock,id card
law|gavel,balance,scale
compliance|policy,gavel,verified user,clipboard check,rule
ethics|balance,scale,heart,volunteer activism
audit|find in page,fact check,policy,search,clipboard check
thank you|favorite,heart,volunteer activism,sentiment satisfied
tax|receipt,percent,account balance,calculator,receipt tax
accounting|calculator,receipt,account balance,calculate
finance|account balance,bank,payments,coin,finance
receipt|receipt
invoice|receipt,request quote,file invoice,description
payment|credit card,payments,cash,wallet
purchase order|shopping cart,receipt,assignment,shopping bag
delivery|local shipping,truck,package,delivery
logistics|local shipping,truck,package,warehouse,container
inventory|inventory,package,box,warehouse
warehouse|warehouse,garage,package
factory|factory
manufacturing|precision manufacturing,factory,settings,gear
equipment|settings,tools,build,construction,wrench
retail store|storefront,store,shop
online shopping|shopping cart,shopping bag,basket
marketing|campaign,megaphone,speakerphone,ads
advertising|ads click,campaign,megaphone,ad
branding|brand,diamond,star,palette,registered
campaign|campaign,megaphone,flag
event|event,celebration,confetti,calendar,ticket
content creation|edit,article,movie,photo,pencil
video|video,movie,play circle,videocam,film
graphic design|palette,brush,design services,pen tool
programming|code,terminal,brackets
data center|server,database,dns,storage
cloud computing|cloud
artificial intelligence|smart toy,robot,psychology,brain,sparkles,neurology
big data|database,analytics,storage,hub
mobile app|smartphone,apps,device mobile,phone android
website|language,web,globe,browser,world
network|hub,lan,network,wifi,share
eco friendly|eco,leaf,recycling,plant
renewable energy|solar power,wind power,eco,windmill,leaf,co2
energy|bolt,flash,battery,energy
circular economy|recycling,recycle,autorenew
sustainability|eco,leaf,recycling,globe,plant
corporate social responsibility|volunteer activism,heart handshake,handshake,favorite
donation|volunteer activism,heart,redeem,gift,coin
volunteer|volunteer activism,hand heart,groups,heart
globe|globe,public,language,world,earth
global business|public,globe,world,travel explore,flight
container ship|directions boat,ship,sailing,container
import cargo|package import,ship,input,container,package
region|map,location,map pin,distance
city|location city,apartment,buildings,skyscraper,building
hospital|local hospital,hospital,building hospital
health|favorite,health,heart,heartbeat,monitor heart
medical|medical services,stethoscope,first aid,pill
public official|person,account balance,badge,user
government building|account balance,bank,building,landmark
policy document|policy,description,gavel,file
citizens|groups,users,diversity,people
family|family restroom,family,home,users
newborn baby|child care,baby,baby carriage,stroller
elderly people|elderly,old,wheelchair,accessible
young people|groups,school,person,backpack
disabled person|accessible,wheelchair,accessibility
multicultural family|diversity,family restroom,globe,groups
communication|forum,chat,message,messages
angry customer|sentiment dissatisfied,mood angry,feedback,support agent
consultation|support agent,forum,headset,messages
customer support|support agent,headset,contact support,help
announcement megaphone|campaign,megaphone,speakerphone,notifications
explaining|info,help,signpost,info circle
warning sign|warning,alert triangle
stop sign|block,forbid,do not disturb,ban,prohibited
check mark|check,check circle,task alt
progress|progress activity,loader,hourglass,donut,pending
patience|hourglass,pending,schedule,clock
start|play,rocket,flag,power
end|stop,flag,finish,close
first step|looks one,first page,flag,start
last step|last page,flag,finish
previous step|arrow back,arrow left,undo,history
next step|arrow forward,arrow right,redo
comparison|compare,compare arrows,scale,balance,columns
feature list|star,list,featured,checklist
summary notes|summarize,notes,short text,clipboard
conclusion|check circle,flag,done all,gavel
table of contents|toc,list,menu book,list numbers
reference book|menu book,bookmark,info,book
source link|link,quote,book,format quote
question mark|help,question mark,question
answer|chat,check circle,message,reply
conference room|meeting room,presentation,groups,door
money|payments,cash,coin,money bag
clock|clock,schedule,time
time management|schedule,timer,clock,alarm,hourglass
stress|psychology,mood sad,sentiment stressed,bolt,brain
burnout|battery low,local fire department,flame,battery empty
work life balance|balance,scale,self improvement,yoga
motivation|rocket,flame,bolt,local fire department
challenge|mountain,flag,landscape,trophy
success|trophy,check circle,flag,award
failure|cancel,mood sad,thumb down,error
victory|trophy,award,medal,emoji events
first place|trophy,medal,looks one,military tech
winner podium|podium,leaderboard,trophy,medal
excel|excel,spreadsheet,table view
chatgpt ai|openai,chatgpt,robot
reservation|event available,calendar check,bookmark
`;

/** 뜻 표의 영어 → 아이콘에 쓰이는 말들. */
const ideas: ReadonlyMap<string, readonly string[]> = new Map(
  table
    .trim()
    .split("\n")
    .map((line) => {
      const [english, words] = line.split("|");
      return [english, words.split(",")];
    }),
);

/** 영어로 옮긴 검색어로 찾아볼 말들. 앞의 것일수록 잘 맞는다. */
export function ideasOf(english: string): string[] {
  const known = ideas.get(english);
  if (known) return [...new Set([english, ...known])];
  // 상표 아이콘의 이름은 "kakaotalk"뿐이라, "카카오톡 로고"는 로고를 떼고 찾는다.
  const brand = english.replace(/ logo( design)?$/, "");
  if (brand !== english) return [...new Set([brand, ...(ideas.get(brand) ?? []), english])];
  // 여러 낱말이면 그 안의 아는 표현("recruitment", "strategy")으로 찾는다.
  const inside = [...ideas].flatMap(([key, words]) =>
    ` ${english} `.includes(` ${key} `) ? [key, ...words] : [],
  );
  return [...new Set([english, ...inside])];
}
