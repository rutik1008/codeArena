const axios = require('axios');

function githubClient() {
    return axios.create({
        baseURL: 'https://api.github.com',
        headers: {
            Authorization: `Bearer ${process.env.GITHUB_TOKEN}`,
            Accept: 'application/vnd.github+json'
        }
    });
}

// Source file extensions worth sending to the LLM. Kept tight so we don't
// burn tokens on config files, lockfiles, or generated output.
const CODE_EXTENSIONS = ['.js', '.jsx', '.ts', '.tsx', '.py', '.java', '.cpp', '.c'];

// Recursively lists a repo's file tree, then fetches the content of files
// that look like real source code (skipping node_modules/dist/build).
// Returns an array of { path, content }.
const fetchRepoSourceFiles = async (owner, repo, maxFiles = 8) => {
    const http = githubClient();

    const { data: repoInfo } = await http.get(`/repos/${owner}/${repo}`);
    const defaultBranch = repoInfo.default_branch;

    const { data: tree } = await http.get(`/repos/${owner}/${repo}/git/trees/${defaultBranch}?recursive=1`);

    const candidates = tree.tree
        .filter((item) => item.type === 'blob')
        .filter((item) => CODE_EXTENSIONS.some((ext) => item.path.endsWith(ext)))
        .filter((item) => !item.path.includes('node_modules') && !item.path.includes('dist') && !item.path.includes('build'))
        .slice(0, maxFiles);

    const files = [];
    for (const item of candidates) {
        const { data: blob } = await http.get(item.url);
        const content = Buffer.from(blob.content, blob.encoding).toString('utf-8');
        files.push({ path: item.path, content });
    }

    return files;
};

module.exports = { fetchRepoSourceFiles };
