import { POST as save } from '../route';

// The same save as POST /api/watch-history, under its older name.
export async function POST(request) {
    return save(request);
}

export async function PUT(request) {
    return save(request);
}
