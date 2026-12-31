'use strict';
// A working example assembled from a normal starting factory, including research costs.
Ore.exampleFactory=function(){
  const {Factory,techs,extend,route,basic,guide}=Ore;
  const f=new Factory();
  const until=test=>{
    for(let i=0;i<4800&&!test();i++){f.step();f.events.length=0}
    if(!test())throw Error('Example production stalled');
  };
  const tech=k=>{until(()=>f.canTech(techs[k]));f.research(k)};
  const order=n=>until(()=>f.order>=n);
  const build=(factory,...list)=>{
    const result=factory.edit(list,[],true);
    if(!result.ok)throw Error(result.reason||'Empty layout');
  };
  const lay=(...specs)=>build(f,...specs.map(args=>basic(...args)));
  const path=(...points)=>{
    let p=[{x:points[0][0],y:points[0][1]}];
    for(let [x,y] of points.slice(1))extend(p,{x,y});
    build(f,...route(f,p,0));
  };
  build(f,...guide(f));order(1);tech('metal');
  build(f,...guide(f));order(2);
  build(f,...guide(f));order(3);
  tech('sorting');tech('gears');tech('steel');tech('mixer');
  build(f,...guide(f));order(4);


  lay([-14,-2,'mine',3],[-9,-6,'oven',0,'bar'],[-4,-6,'mine'],[-1,-6,'oven',0,'steel'],
    [1,-5,'split'],[2,-6,'press',0,'pipe']);
  path([-13,-3],[-13,-5],[-9,-5]);
  path([-7,-5],[-7,-8],[-1,-8],[-1,-6]);
  path([-2,-5],[-1,-5]);
  path([1,-4],[1,-2]);
  path([4,-5],[4,-3],[1,-3]);
  lay([5,-7,'mine',1],[6,-5,'oven',1,'cement'],[10,-6,'mine',2]);
  path([5,-5],[5,-4],[6,-4]);
  path([9,-6],[8,-6],[8,-5],[7,-5]);
  path([6,-3],[4,-3]);
  order(5);tech('supply');
  lay([4,1,'mix',2,'concrete'],[3,3,'dock',3,'cement'],[8,5,'mine',2],[13,-3,'mine',1]);
  path([13,-1],[13,1],[5,1]);
  path([7,5],[5,5],[5,2]);
  path([3,1],[1,1]);
  order(6);tech('freight');tech('power');tech('join');tech('refine');
  f.history.length=0;
  return f;
};
