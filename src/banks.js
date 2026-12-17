export const BANKS = [
  { id: 'hot100', name: 'HOT 100', count: 100, file: 'questions.json', plan: 'top-100-liked', randomCategories: true },
  { id: 'interview150', name: '面试经典 150', count: 150, file: 'interview150.json', plan: 'top-interview-150', randomCategories: true },
  { id: 'offer', name: '剑指 Offer', count: 75, file: 'offer.json', plan: 'coding-interviews', randomCategories: true },
  { id: 'scenarios', name: '场景实战', count: 36, file: 'scenarios.json', kind: 'discussion', randomCategories: true },
  { id: 'system-design', name: '系统设计', count: 60, file: 'system-design.json', kind: 'discussion', randomCategories: true },
  { id: 'devops-sre', name: 'DevOps / SRE', count: 36, file: 'devops-sre.json', kind: 'discussion', randomCategories: true },
  { id: 'data-middleware', name: '数据与中间件', count: 80, file: 'data-middleware.json', kind: 'discussion', randomCategories: true },
  { id: 'os-network', name: '操作系统与网络', count: 52, file: 'os-network.json', kind: 'discussion', randomCategories: true },
  { id: 'languages-frameworks', name: 'Java 与后端框架', count: 60, file: 'languages-frameworks.json', kind: 'discussion', randomCategories: true },
  { id: 'data-structures-algorithms', name: '数据结构与算法', count: 50, file: 'data-structures-algorithms.json', kind: 'discussion', randomCategories: true },
  { id: 'design-patterns', name: '设计模式', count: 30, file: 'design-patterns.json', kind: 'discussion', randomCategories: true },
  { id: 'algorithm-fasttrack', name: '算法题速通', count: 170, file: 'algorithm-fasttrack.json', curated: true, randomCategories: true },
  { id: 'frontend-engineering', name: '前端工程与浏览器', count: 50, file: 'frontend-engineering.json', kind: 'discussion', randomCategories: true },
  { id: 'ai-llm-engineering', name: 'AI 与 LLM 工程', count: 50, file: 'ai-llm-engineering.json', kind: 'discussion', randomCategories: true },
];

export function bankById(id) {
  return BANKS.find(bank => bank.id === id);
}

export function storageKey(bankId) {
  return bankId === 'hot100' ? 'hot100-review:v1' : `hot100-review:v1:${bankId}`;
}
