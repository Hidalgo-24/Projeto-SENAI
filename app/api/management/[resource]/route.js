import { NextResponse } from 'next/server';
import { createRecord, listRecords } from '../../../../lib/db';

export const runtime = 'nodejs';

export async function GET(_request, { params }) {
  try {
    const { resource } = await params;
    return NextResponse.json(listRecords(resource));
  } catch (error) { return NextResponse.json({ error: error.message }, { status: 400 }); }
}

export async function POST(request, { params }) {
  try {
    const { resource } = await params;
    const id = createRecord(resource, await request.json());
    return NextResponse.json({ id, message: 'Cadastro salvo com sucesso.' }, { status: 201 });
  } catch (error) { return NextResponse.json({ error: error.message }, { status: 400 }); }
}
