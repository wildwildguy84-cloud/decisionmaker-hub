/* Visual classifications only. Input board is never mutated. */
(function(root){
  'use strict';
  function classify(grid, wall){
    var seen=new Set(), groups=[], H=grid.length, W=grid[0].length;
    for(var r=0;r<H;r++)for(var c=0;c<W;c++){
      var key=r+','+c;
      if(grid[r][c]!==wall || seen.has(key))continue;
      var q=[[r,c]];seen.add(key);
      for(var i=0;i<q.length;i++){
        var a=q[i], next=[[a[0]-1,a[1]],[a[0]+1,a[1]],[a[0],a[1]-1],[a[0],a[1]+1]];
        next.forEach(function(n){var k=n[0]+','+n[1];if(n[0]>=0&&n[0]<H&&n[1]>=0&&n[1]<W&&grid[n[0]][n[1]]===wall&&!seen.has(k)){seen.add(k);q.push(n);}});
      }
      var r0=Math.min.apply(null,q.map(function(a){return a[0]})),r1=Math.max.apply(null,q.map(function(a){return a[0]})),c0=Math.min.apply(null,q.map(function(a){return a[1]})),c1=Math.max.apply(null,q.map(function(a){return a[1]}));
      var rh=r1-r0+1,cw=c1-c0+1, rel=q.map(function(a){return [a[0]-r0,a[1]-c0]});
      var s=new Set(rel.map(function(a){return a.join(',')})),kind=null,mirror=false;
      function eq(pattern,m){return pattern.length===rel.length&&pattern.every(function(a){return s.has(a[0]+','+(m?cw-1-a[1]:a[1]))})}
      if(rh===4&&cw===2&&q.length===8)kind='island';
      else if(rh===2&&cw===2&&q.length===3){
        if(!s.has('1,0'))kind='lake-ne';
        else if(!s.has('1,1')){kind='lake-ne';mirror=true;}
        else if(!s.has('0,1'))kind='lake-sw';
        else{kind='lake-sw';mirror=true;}
      }else if(rh===3&&cw===3&&q.length===5){
        var shapes=[['ridge-ne',[[0,0],[0,1],[0,2],[1,2],[2,2]]],['ridge-sw',[[0,0],[1,0],[2,0],[2,1],[2,2]]],['ridge-z',[[0,0],[0,1],[1,1],[1,2],[2,2]]]];
        for(var j=0;j<shapes.length;j++){if(eq(shapes[j][1],false)){kind=shapes[j][0];break;}if(eq(shapes[j][1],true)){kind=shapes[j][0];mirror=true;break;}}
      }
      if(kind)groups.push({kind:kind,mirror:mirror,cells:q,r0:r0,r1:r1,c0:c0,c1:c1});
    }
    return groups;
  }
  root.JellyVisualPack={classify:classify};
})(typeof window==='undefined'?globalThis:window);
