// Football Rush attributes are deliberately tuned for the small-sided game.
// An immutable ID indexes cards, head geometry, motion and wire identities.
// name, label, full name, country, position, secondary, shirt, celebration,
// cm, kg, arm and leg scales, skin, hair, boot, traditional position group,
// pace/shooting/passing/dribbling/defence/physical/foot/weak/stars/overrides
const data=[
 ['하피냐','RAPHINHA','Raphinha','브라질','LW',['RW'],11,'wings',
  176,68,1.01,1.045,0xad7456,0x201919,0xb6ec83,'wide',[93,86,85,91,48,77,-1,4,5,{curve:94,cross:94,aggression:87}]],
 ['로드리','RODRI','Rodri','스페인','CDM',['CM'],16,'captain',
  191,82,1.065,1.035,0xc68b69,0x312321,0xffffff,'CM',[74,82,92,84,91,90,1,4,3,{power:92,intercept:96,awareness:96,endurance:94}]],
 ['비르츠','WIRTZ','Florian Wirtz','독일','CAM',['CM','LW'],10,'pulse',
  177,71,1,1.014,0xe0a384,0x5b4034,0xe2ef59,'CM',[85,84,92,94,51,65,1,4,5,{vision:97,agility:96,balance:95}]],
 ['뤼디거','RÜDIGER','Antonio Rüdiger','독일','CB',['DF'],22,'march',
  190,86,1.095,1.092,0x623a2e,0x181416,0xff773e,'DF',[86,52,73,70,92,95,1,3,2,{speed:93,aggression:98,strength:97,stand:95}]],
 ['노이어','NEUER','Manuel Neuer','독일','GK',[],1,'keeperCall',
  193,93,1.12,1.06,0xd39c79,0x795742,0xffffff,'GK',[66,31,78,64,64,86,1,4,1,{diving:89,handling:89,reflex:90,position:92,kick:96,oneOnOne:95}]],
 ['케인','KANE','Harry Kane','잉글랜드','ST',['CF'],9,'archer',
  188,86,1.044,1.02,0xd5a086,0x856451,0xffa766,'ST',[74,95,87,83,49,88,1,5,3,{finishing:98,penalty:99,power:96,heading:94,vision:93}]],
 ['사카','SAKA','Bukayo Saka','잉글랜드','RW',['RM'],7,'bounce',
  178,72,1.055,1.01,0x704330,0x1e181a,0xeafc8d,'wide',[90,86,88,91,61,75,-1,4,4,{balance:94,dribble:94,cross:90,endurance:93}]],
 ['페드리','PEDRI','Pedri','스페인','CM',['CAM'],8,'glasses',
  174,62,.985,1.025,0xcb906c,0x30201b,0x75f8ef,'CM',[83,78,93,94,78,72,1,4,4,{shortPass:98,vision:96,control:97,endurance:94}]],
 ['살리바','SALIBA','William Saliba','프랑스','CB',['DF'],2,'guard',
  192,92,1.105,1.083,0x885744,0x211b1c,0xfaf7f2,'DF',[85,48,75,76,94,91,1,3,2,{mark:96,stand:97,slide:93,speed:90}]],
 ['알리송','ALISSON','Alisson Becker','브라질','GK',[],1,'roar',
  193,91,1.106,1.048,0xc68663,0x2a1d19,0x99db52,'GK',[65,28,75,62,58,89,1,3,1,{diving:91,handling:94,reflex:95,position:93,kick:87,oneOnOne:97}]],
 ['메시','MESSI','Lionel Messi','아르헨티나','RW',['CF','CAM'],10,'sky',
  170,72,.975,.98,0xd79973,0x39271f,0xefd38a,'wide',[87,94,96,98,40,70,-1,4,5,{curve:99,freeKick:98,dribble:99,vision:99,acceleration:95,balance:99}]],
 ['손흥민','SON','Son Heung-min','대한민국','LW',['ST'],7,'camera',
  183,78,1.024,1.054,0xd39975,0x211b19,0xf5fffe,'wide',[93,92,84,89,44,77,1,5,4,{finishing:96,longShot:97,curve:97,acceleration:94,speed:94}]],
 ['더브라위너','DE BRUYNE','Kevin De Bruyne','벨기에','CAM',['CM'],17,'assist',
  181,76,1.037,1.018,0xe0a185,0xae8054,0xe6f451,'CM',[79,89,97,87,68,81,1,5,4,{longPass:99,cross:99,vision:99,power:96}]],
 ['반다이크','VAN DIJK','Virgil van Dijk','네덜란드','CB',['DF'],4,'tower',
  193,92,1.121,1.074,0xa26b4c,0x281d1c,0xfc9753,'DF',[83,63,84,77,95,96,1,3,2,{strength:99,heading:98,jump:97,awareness:98}]],
 ['쿠르투아','COURTOIS','Thibaut Courtois','벨기에','GK',[],1,'reach',
  200,96,1.16,1.115,0xc88768,0x30201c,0xffffff,'GK',[57,26,72,56,56,91,-1,3,1,{diving:97,handling:96,reflex:94,position:96,kick:80,oneOnOne:93}]]
];
export const additions=data.map(([name,short,english,nation,position,secondary,number,celebration,heightCm,weightKg,armLength,legLength,skin,hair,boot,role,stats],i)=>({
 id:35+i,name,short,english,nation,position,secondary,number,celebration,heightCm,weightKg,armLength,legLength,skin,hair,boot,role,stats,keeper:role==='GK'
}));
export const newKeeperIds=additions.filter(p=>p.keeper).map(p=>p.id);
