/* Check actual transformed crowd placements, including the general scatter. */
'use strict';
const fs=require('fs'), path=require('path'), vm=require('vm'), assert=require('assert');
const files=['10-math','20-textures','30-geom','40-data','50-build-mount','55-build-temple'];
const code=files.map(f=>fs.readFileSync(path.join(__dirname,'../src',f+'.js'),'utf8')).join('\n');
const result=vm.runInNewContext(code+`
(()=>{
  const B=new Builder(), people=[];
  const person=B.person;
  B.person=function(o){
    const m=this.M, x=m[0]*o.x+m[8]*o.z+m[12], z=m[2]*o.x+m[10]*o.z+m[14];
    const [px,pz]=toPrecinct(x,z);
    const inner=px>cu(AZ.x0) && px<cu(AZ.x1) && pz>cu(AZ.z0) && pz<cu(AZ.z1);
    people.push({gender:o.gender,role:o.role,inner,priestArea:inner && px<cu(EW.israelW),x,z});
    person.call(this,o);
  };
  buildPeople(B);
  let badWinding=0, triangles=0;
  for(const g of B.groups.values()){
    if(![...g.pos,...g.nrm,...g.uv].every(Number.isFinite)) throw Error('Non-finite figure');
    for(let i=0;i<g.idx.length;i+=3){
      const ids=g.idx.slice(i,i+3), p=ids.map(k=>g.pos.slice(k*3,k*3+3));
      const cross=V3.cross(V3.sub(p[1],p[0]),V3.sub(p[2],p[0]));
      const n=ids.map(k=>g.nrm.slice(k*3,k*3+3)).reduce((a,b)=>a.map((v,j)=>v+b[j]),[0,0,0]);
      if(V3.dot(cross,n)<-1e-8) badWinding++;
      triangles++;
    }
  }
  return {people,badWinding,triangles,stack:B.stack.length};
})()`,{console,document:{},performance});
assert.equal(result.stack,1,'balanced figure transforms');
assert.equal(result.badWinding,0,'outward figure winding');
assert(result.people.length>180,'crowd populated');
assert(result.people.some(p=>p.gender==='woman'),'women present in permitted areas');
assert(result.people.some(p=>p.inner&&p.role==='priest'),'priests present');
assert(!result.people.some(p=>p.inner&&p.gender==='woman'),'no women in inner courts');
assert(!result.people.some(p=>p.priestArea&&p.role!=='priest'),'only priests in priest area');
console.log(`${result.people.length} people; ${result.people.filter(p=>p.gender==='woman').length} women, all outside inner courts; ${result.triangles} triangles; winding and attributes valid.`);
