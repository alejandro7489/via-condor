import {Journey,timings,neighbors,shortest,lines,towns} from '../src/railway.js'
import test from 'node:test'
import assert from 'node:assert/strict'
for(const line of lines){
  test('shift '+(line.id+1)+' can be completed from every previous terminus with a single switch',()=>{
    for(const from of line.id? lines[line.id-1].mail:[line.from]){
      for(const time of timings){
        const j=new Journey(line.id,from)
        assert.ok(j.best>0)
        for(let i=0;i<j.best;i++){
          const target=j.hint
          for(let guard=0;j.pick.to!==target&&guard<5;guard++)j.scan(time,time)
          assert.equal(j.pick.to,target)
          assert.ok(!line.closed.includes(j.pick.id))
          assert.ok(j.choose())
          assert.equal(j.choose(),null)
          j.arrive()
        }
        assert.equal(j.phase,'stamp')
        assert.ok(j.perfect)
        assert.equal(j.choose(),null)
      }
    }
  })
  test('shift '+(line.id+1)+' cannot strand anyone on a detour',()=>{
    for(const town of Object.keys(towns)){
      assert.ok(neighbors(town,line.closed).length)
      assert.ok(shortest(town,line.mail,line.closed).length<10)
    }
  })
}
test('no action is committed by timeout, undo restores the letter',()=>{
  const j=new Journey(1)
  j.scan(91,2)
  assert.equal(j.history.length,0)
  assert.equal(j.choose('torre'),null)
  j.choose('valle');j.arrive()
  assert.equal(j.pending.length,1)
  assert.equal(j.back().to,'flor')
  assert.equal(j.pending.length,2)
  assert.equal(j.at,'flor')
  assert.equal(j.history.length,0)
})
