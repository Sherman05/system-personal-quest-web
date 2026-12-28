export const uid = () => crypto.randomUUID();
export const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`; };
export function blankState() {
  return {LastModifiedUtc:'2000-01-01T00:00:00Z', LanguageCode:'ru', PlayerName:'PLAYER', ArcName:'PERSONAL QUEST', ArcStart:new Date().toISOString(), ArcEnd:'2027-08-31T00:00:00', Xp:0, Agency:0, MatrixRevision:2,
    Goals:[], Quests:[], NextMoves:[], JournalEntries:[], Quotes:[], Matrix:{MainGoal:'Моя главная цель', Directions:['ФИНАНСЫ','КАРЬЕРА','ФИЗИЧЕСКАЯ ФОРМА','ЗДОРОВЬЕ','ЯЗЫКИ','ОТНОШЕНИЯ','АВТОНОМИЯ','ЖИВАЯ ЖИЗНЬ'].map(Title => ({Id:uid(),Title,Items:Array.from({length:8},() => ({Id:uid(),Title:'',Kind:'habit',IsEnabled:false,CompletionCount:0}))}))}};
}
export function validateState(value) {
  if (!value || typeof value !== 'object' || !value.Matrix || typeof value.Matrix.MainGoal !== 'string' || value.Matrix.MainGoal.length > 20000 || !Array.isArray(value.Matrix.Directions) || value.Matrix.Directions.length !== 8) throw new Error('Invalid SYSTEM matrix');
  for (const dir of value.Matrix.Directions) {
    if (!dir || typeof dir.Title !== 'string' || !Array.isArray(dir.Items) || dir.Items.length !== 8) throw new Error('Invalid matrix direction');
    dir.Id ||= uid();
    for (const item of dir.Items) {
      if (!item || typeof item.Title !== 'string' || !['habit','quality','milestone'].includes(item.Kind)) throw new Error('Invalid matrix item');
      item.Id ||= uid(); item.IsEnabled ??= true; item.CompletionCount ??= 0;
    }
  }
  for (const name of ['Goals','Quests','JournalEntries','Quotes','NextMoves']) {
    value[name] ??= [];
    if (!Array.isArray(value[name]) || value[name].length > 50000 || value[name].some(item => !item || typeof item !== 'object' || Array.isArray(item))) throw new Error('Invalid collection: '+name);
  }
  for (const q of value.Quests) if (typeof q.Title !== 'string' || !Number.isFinite(q.XpReward) || q.XpReward < 0 || q.XpReward > 10000) throw new Error('Invalid quest');
  for (const q of value.Quests.filter(q => q.Type === 'MATRIX')) {
    q.LocalizationKey = null;
    const source = value.Matrix.Directions.flatMap(d => d.Items).find(i => i.Id === q.SourceMatrixItemId);
    if (source && !q.IsCompleted) q.Title = source.Title;
  }
  for (const g of value.Goals) if (typeof g.Name !== 'string' || !Number.isFinite(g.CurrentValue) || !Number.isFinite(g.TargetValue)) throw new Error('Invalid goal');
  for (const j of value.JournalEntries) if (typeof j.Title !== 'string' || typeof j.Body !== 'string') throw new Error('Invalid journal');
  for (const q of value.Quotes) if (typeof q.Text !== 'string') throw new Error('Invalid quote');
  if (!Number.isFinite(value.Xp) || value.Xp < 0 || !Number.isFinite(Date.parse(value.LastModifiedUtc))) throw new Error('Invalid state metadata');
  value.LanguageCode = ['ru','en','ja'].includes(value.LanguageCode) ? value.LanguageCode : 'ru';
  return value;
}
export function generateQuests(state) {
  const date = today();
  const existing = state.Quests.filter(q => q.Type === 'MATRIX' && q.CreatedAt?.slice(0,10) === date);
  const used = new Set(existing.map(q => q.SourceMatrixDirectionId));
  const enabled = item => item.IsEnabled && item.Title.trim() && !(item.Kind === 'milestone' && item.CompletionCount > 0);
  const dirs = state.Matrix.Directions.filter(d => !used.has(d.Id) && d.Items.some(enabled)).sort((a,b) => Math.min(...a.Items.filter(enabled).map(i => Date.parse(i.LastScheduledDate) || 0)) - Math.min(...b.Items.filter(enabled).map(i => Date.parse(i.LastScheduledDate) || 0)));
  let count = 0;
  for (const dir of dirs.slice(0, Math.max(0,3-existing.length))) {
    const item = dir.Items.filter(enabled).sort((a,b) => (Date.parse(a.LastScheduledDate)||0)-(Date.parse(b.LastScheduledDate)||0) || a.CompletionCount-b.CompletionCount)[0];
    item.LastScheduledDate = date+'T00:00:00';
    state.Quests.unshift({Id:uid(),Title:item.Title,Type:'MATRIX',CreatedAt:date+'T'+new Date().toTimeString().slice(0,8),XpReward:item.Kind==='milestone'?15:item.Kind==='quality'?10:5,SourceMatrixItemId:item.Id,SourceMatrixDirectionId:dir.Id,IsCompleted:false}); count++;
  }
  return count;
}
export function completeQuest(state, id) {
  const q = state.Quests.find(q => q.Id === id);
  if (!q || q.IsCompleted) return false;
  q.IsCompleted = true; q.CompletedAt = new Date().toISOString(); state.Xp += q.XpReward;
  const item = state.Matrix.Directions.flatMap(d => d.Items).find(i => i.Id === q.SourceMatrixItemId);
  if (item) { item.CompletionCount++; item.LastCompletedDate = q.CompletedAt; }
  return true;
}
export function goalProgress(goal) {
  const start = goal.StartValue ?? 0, distance = goal.TargetValue-start;
  return Math.max(0,Math.min(100,distance===0?(goal.CurrentValue===goal.TargetValue?100:0):100*(goal.CurrentValue-start)/distance));
}
