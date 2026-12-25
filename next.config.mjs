const basePath = process.env.GITHUB_ACTIONS ? '/kylesdomain' : process.env.NEXT_PUBLIC_BASE_PATH || '';
export default {output:'export',basePath,images:{unoptimized:true},trailingSlash:true};
