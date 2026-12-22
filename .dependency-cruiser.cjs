// Luật phụ thuộc (Kế hoạch v2 mục 2.3). Luật 5 (xem trước của Admin chấm qua API) và
// luật 6–7 (gọi mạng) kiểm bằng test và ESLint, không kiểm được bằng đồ thị import.
const PRIVATE_CONTENT = '^packages/content/src/(private/|common/private|forms/[^/]+/(private|editor))';

/** @type {import('dependency-cruiser').IConfiguration} */
module.exports = {
  forbidden: [
    {
      name: 'student-khong-import-console-grading-dap-an',
      comment: 'Luật 1: App học sinh không được chứa mã chấm hay đáp án.',
      severity: 'error',
      from: { path: '^apps/student/' },
      to: { path: ['^apps/console/', '^packages/grading/', PRIVATE_CONTENT] },
    },
    {
      name: 'giao-dien-khong-import-grading-dap-an',
      comment: 'Luật 1 mở rộng: gói giao diện dùng ở App học sinh (ui, task-ui) không chứa mã chấm hay đáp án.',
      severity: 'error',
      from: { path: '^packages/(ui|task-ui)/' },
      to: { path: ['^packages/grading/', PRIVATE_CONTENT] },
    },
    {
      name: 'packages-khong-import-apps',
      comment: 'Luật 2.',
      severity: 'error',
      from: { path: '^packages/' },
      to: { path: '^apps/' },
    },
    {
      name: 'apps-khong-import-lan-nhau',
      comment: 'Luật 3.',
      severity: 'error',
      from: { path: '^apps/([^/]+)/' },
      to: { path: '^apps/', pathNot: '^apps/$1/' },
    },
    {
      name: 'routes-khong-goi-thang-db',
      comment: 'Luật 4: route đi qua policy và domain, không gọi db.',
      severity: 'error',
      from: { path: '^apps/api/src/routes/' },
      to: { path: '^apps/api/src/db/' },
    },
    {
      name: 'cong-khai-khong-import-rieng',
      comment: 'Phần công khai của content không được kéo theo phần riêng (đáp án).',
      severity: 'error',
      from: {
        path: '^packages/content/src/(public/|common/public|forms/[^/]+/public)',
      },
      to: { path: PRIVATE_CONTENT },
    },
    {
      name: 'khong-doc-tai-lieu',
      comment: 'Mã sản phẩm không import hay đọc từ Tài liệu/ (gồm Bài mẫu HTML).',
      severity: 'error',
      from: {},
      to: { path: '^Tài liệu/' },
    },
    {
      name: 'khong-vong-tron',
      severity: 'error',
      from: {},
      to: { circular: true },
    },
    {
      name: 'khong-phu-thuoc-chua-khai-bao',
      comment: 'Gói workspace (@gsec/*) đi qua symlink nên bỏ qua; pnpm đã chặn import gói không khai báo.',
      severity: 'error',
      from: {},
      to: {
        dependencyTypes: ['npm-no-pkg', 'npm-unknown', 'unknown', 'undetermined'],
        // `cloudflare:workers` do môi trường chạy của Worker cấp, không phải gói npm.
        pathNot: ['^packages/', '^cloudflare:'],
      },
    },
  ],
  options: {
    doNotFollow: { path: 'node_modules' },
    exclude: { path: ['node_modules', '/dist/', '/coverage/', '\\.wrangler'] },
    tsPreCompilationDeps: true,
    tsConfig: { fileName: 'tsconfig.base.json' },
    combinedDependencies: true,
    enhancedResolveOptions: {
      exportsFields: ['exports'],
      conditionNames: ['import', 'require', 'node', 'default', 'types'],
      mainFields: ['module', 'main', 'types', 'typings'],
    },
  },
};
