const h = React.createElement;
const {parks, axes} = window.atlas;
const poster = (props = {}) => h('image', {href:'poster.jpg', width:1223, height:1286, ...props});
const rectangle = ([x,y,width,height], props = {}) =>
  h('rect', {x,y,width,height,...props});

const center = [130,96];
function radarPoint(axis, fraction) {
  const angle = -Math.PI / 2 + axis * 2 * Math.PI / axes.length;
  return [center[0] + 65*fraction*Math.cos(angle), center[1] + 65*fraction*Math.sin(angle)];
}

function Radar({park}) {
  // Only comparable ordinal judgments occupy the scale. Qualitative facts stay in the legend.
  const tiers = {'보통':1/3,'양호':2/3,'우수':1};
  const measured = axes.map((_,i)=>tiers[park.values[i]] ? radarPoint(i,tiers[park.values[i]]) : null);
  const captions = [[130,17],[212,76],[183,165],[77,165],[45,76]];
  return h('section',{className:'chart'},
    h('h3',null,'01 ｜ 공원별 특징 한눈에 보기'),
    h('svg',{viewBox:'0 0 260 172',role:'img','aria-label':park.name+' 특징 레이더'},
      ...[1/3,2/3,1].map(level=>h('polygon',{key:level,className:'grid-line',
        points:axes.map((_,i)=>radarPoint(i,level).join(',')).join(' ')})),
      ...axes.map((axis,i)=>h('g',{key:axis},
        h('line',{className:'grid-line',x1:center[0],y1:center[1],x2:radarPoint(i,1)[0],y2:radarPoint(i,1)[1]}),
        h('text',{x:captions[i][0],y:captions[i][1],textAnchor:'middle'},axis),
        measured[i] && measured[(i+1)%axes.length] && h('line',{
          x1:measured[i][0],y1:measured[i][1],x2:measured[(i+1)%axes.length][0],y2:measured[(i+1)%axes.length][1],
          stroke:park.color,strokeWidth:2.8}),
        measured[i] && h('circle',{cx:measured[i][0],cy:measured[i][1],r:4.5,fill:park.color})
      ))
    ),
    h('dl',{className:'axis-values'},...axes.map((axis,i)=>h('div',{key:axis},
      h('dt',null,axis),h('dd',{className:park.values[i]?'':'missing'},park.values[i] || '자료 보완 예정'))))
  );
}

const mapTiles = Array.from({length:23*15},(_,i)=>[10+(i%23)*11,12+Math.floor(i/23)*11]);
function miniPoint([lat,lon]) {return [132+(lon-126.835)*6400,101-(lat-37.298)*5900];}

function Distribution({park}) {
  const [sx,sy] = miniPoint(campusPlace.at);
  return h('section',{className:'chart'},
    h('h3',null,'02 ｜ 공간 속 공원 분포'),
    h('svg',{viewBox:'0 0 270 185',role:'img','aria-label':park.name+' 및 한양대학교 ERICA 위치'},
      h('defs',null,h('clipPath',{id:'mini-land'},h('path',
        {d:'M15 87 L61 53 L135 14 L177 22 L235 62 L251 109 L223 145 L178 177 L122 170 L80 144 L23 120 Z'}))),
      h('g',{clipPath:'url(#mini-land)'},...mapTiles.map(([x,y])=>
        rectangle([x,y,10,10],{key:x+','+y,rx:1,fill:'#d9e2cf'}))),
      h('polygon',{points:geography.campus.map(point=>miniPoint(point).join(',')).join(' '), fill:'#9dbfd0',opacity:.65}),
      ...parks.map(item=>{
        const [x,y]=miniPoint(geoParks.get(item.id).at);
        return rectangle([x-8,y-8,16,16],{key:item.id,rx:2,
          fill:item.id===park.id?item.shade:'#c0ccb5',
          stroke:item.id===park.id?'#385846':'none',strokeWidth:1.3});
      }),
      h('path',{d:'M0 6C-9-4-5-8 0-8S9-4 0 6Z',transform:'translate('+sx+' '+sy+')',fill:'#506d7a'}),
      h('circle',{cx:sx,cy:sy-3,r:2,fill:'#fff'}),
      h('text',{x:sx+8,y:sy-6,stroke:'#fbf6ec',strokeWidth:3,paintOrder:'stroke'},'한양대학교 ERICA')
    ),
    h('div',{className:'map-key'},h('span',{style:{background:park.shade}}),park.name+' · '+park.rating)
  );
}

function Summary({park}) {
  const route = geoParks.get(park.id).route;
  const fields = [
    ['공원',park.name],['종합 평점',park.rating],
    ['러닝 환경',park.values[0] || '자료 보완 예정'],['조명',park.lighting],
    ['도보 경로',h('span',{className:'map-key'},h('span',{style:{background:park.color}}),'ERICA ↔ '+park.name)],
    ...(park.feature[0] === '러닝 코스' ? [] : [park.feature]),
    ...(route ? [['캠퍼스 입구에서',(route.meters/1000).toFixed(2)+' km (지도 경로)']] : []),
  ];
  return h('section',{className:'chart'},
    h('h3',null,'03 ｜ 핵심 정보 요약'),
    h('dl',{className:'summary'},...fields.map(([label,value])=>h('div',{key:label},
      h('dt',null,label),h('dd',null,value))))
  );
}

function Details({park, close, closeRef}) {
  return h('aside',{className:'details',id:'park-details','aria-labelledby':'park-title',style:{'--route-color':park.color}},
    h('header',{className:'detail-header'},
      h('div',null,h('h2',{id:'park-title'},park.name),
        h('p',null,park.feature.join(' ')+' · 조명 '+park.lighting)),
      h('strong',{className:'score','aria-label':'종합 평점 '+park.rating},park.rating),
      h('button',{className:'close',type:'button',ref:closeRef,onClick:close,'aria-label':'공원 정보 닫기'},'×')
    ),
    h('div',{key:park.id,className:'detail-content'},
      h('p',{className:'route-note'},h('strong',null,'캠퍼스 입구에서 도보'),geoParks.get(park.id).route ? '지도 보행망을 기준으로 계산한 경로입니다. 종점은 공원 표시점과 가장 가까운 보행로입니다.' : '지도 보행망에서 연결 경로를 확인하지 못했습니다.'),
      h(Radar,{park}),h(Distribution,{park}),h(Summary,{park}))
  );
}


function LocationDetails({place,close}) {
  return h('aside',{className:'details location-details','aria-labelledby':'location-title'},
    h('header',{className:'detail-header'},
      h('div',null,h('h2',{id:'location-title'},place.name),h('p',null,categories[place.kind]||'지도에 등록된 장소')),
      h('button',{className:'close',type:'button',onClick:close,'aria-label':'장소 정보 닫기'},'×')),
    h('div',{className:'detail-content'},
      place.address && h('p',null,place.address),
      place.hours && h('p',null,'등록된 영업시간 · '+place.hours),
      h('p',null,place.at.map(value=>value.toFixed(6)).join(', ')),
      h('a',{href:'https://map.naver.com/p/search/'+encodeURIComponent(place.name+' 안산'),target:'_blank',rel:'noopener noreferrer'},'NAVER 지도에서 확인'))
  );
}

const directoryGroups = [
  ['공원',place=>place.kind==='park'],
  ['음식·카페',place=>['restaurant','cafe','fast_food'].includes(place.kind)],
  ['상점',place=>place.kind==='shop'],
  ['학교',place=>['school','university'].includes(place.kind)],
  ['전철역',place=>place.kind==='rail'],
  ['하천',place=>place.kind==='river'],
  ['기타',place=>!['park','restaurant','cafe','fast_food','shop','school','university','rail','river'].includes(place.kind)],
].map(([label,includes])=>[label,[...searchIndex,...window.riverWalks].filter(includes)]);
const narrowDirectory=()=>matchMedia('(max-width: 760px)').matches;

function PlaceDirectory({selected,onChoose}) {
  const [open,setOpen]=React.useState(()=>!narrowDirectory());
  const [group,setGroup]=React.useState(0);
  const listRef=React.useRef(null);
  return h('aside',{className:'place-directory','aria-label':'지도 장소 목록'},
    h('button',{type:'button',className:'directory-toggle','aria-expanded':open,'aria-controls':'directory-content',
      onClick:()=>setOpen(value=>!value)},'장소 목록',h('span',{'aria-hidden':true},open?'−':'+')),
    open&&h('div',{id:'directory-content'},
      h('div',{className:'directory-filters','aria-label':'장소 유형'},
        ...directoryGroups.map(([label],index)=>h('button',{key:label,type:'button','aria-pressed':group===index,
          onClick:()=>{setGroup(index);if(listRef.current)listRef.current.scrollTop=0;}},label))),
      h('ul',{className:'directory-list',ref:listRef},
        ...directoryGroups[group][1].map(item=>{
          const icon=item.kind==='river'?'river':placeIcon(item);
          return h('li',{key:item.id},h('button',{type:'button','data-place-id':item.id,
            'aria-pressed':selected?.id===item.id,
            onClick:()=>{if(narrowDirectory())setOpen(false);onChoose(item);}},
            h('svg',{viewBox:'0 0 24 24',className:'directory-icon place-kind-'+icon,'aria-hidden':true},
              h('path',{d:iconPaths[icon]})),
            h('span',null,item.name,item.section&&h('small',null,item.section),item.address&&h('small',null,item.address))));
        }))));
}

function App() {
  const [place,setPlace]=React.useState(null);
  const closeRef=React.useRef(null);
  const frameRef=React.useRef(null);
  const selected=parks.find(park=>park.id===place?.id);
  function close(){setPlace(null);}
  function choose(place){
    setPlace(previous=>previous?.id===place.id?null:place);
  }
  React.useEffect(()=>{
    if(!place)return;
    const escape=event=>{if(event.key==='Escape')close();};
    document.addEventListener('keydown',escape);
    return ()=>document.removeEventListener('keydown',escape);
  },[place]);
  function openLake(event){
    event.preventDefault();
    setPlace(geoParks.get('lake'));
    frameRef.current.scrollIntoView({block:'start'});
    requestAnimationFrame(()=>closeRef.current?.focus());
  }
  return h('main',{className:'geographic-atlas'},
    h('div',{className:'atlas geographic-layout',ref:frameRef},
      h('header',{className:'atlas-heading'},
      h('div',null,h('p',{className:'university-name'},'HANYANG UNIVERSITY ERICA'),
        h('h1',null,'한양대학교 ERICA',h('br'),' 생활하기 좋은 곳'),
        h('p',{className:'atlas-caption'},'안산시 공원의 공간 분포와 이용자 평점 비교')),
      h(PlaceSearch,{onChoose:result=>setPlace({...result})})),
      h(PlaceDirectory,{selected:place,onChoose:choose}),
      h('div',{className:'map-frame'},h(GeographicMap,{place,onChoose:choose,onClose:close})),
      selected ? h(Details,{park:selected,close,closeRef}) :
        place && place.kind!=='river' && place.kind!=='road' && place.kind!=='rail' && h(LocationDetails,{place,close})),
    h('p',{className:'geo-credit'},'지도 및 등록 장소: OpenStreetMap · 공원 평점: 원본 포스터'),
    h('svg',{className:'conclusion',viewBox:'0 1080 1223 141',role:'group','aria-label':'결론'},
      h('title',null,'어떤 공원이 가장 좋을까?'),
      poster(),
      h('g',{className:'park-hit',role:'button',tabIndex:0,'aria-label':'호수공원 더보기',
        onClick:openLake,onKeyDown:event=>{if(event.key==='Enter'||event.key===' ')openLake(event);}},
      rectangle([1043,1120,140,54],{rx:27})))
  );
}
ReactDOM.createRoot(document.getElementById('root')).render(h(App));


