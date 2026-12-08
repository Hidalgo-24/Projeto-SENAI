import { NextResponse } from 'next/server';
import { deleteRecord, updateRecord } from '../../../../../lib/db';

export const runtime = 'nodejs';

export async function PUT(request, { params }) {
  try {
    const { resource, id } = await params;
    updateRecord(resource, id, await request.json());
    return NextResponse.json({ message: 'Cadastro atualizado com sucesso.' });
  } catch (error) { return NextResponse.json({ error: error.message }, { status: 400 }); }
}

export async function DELETE(_request, { params }) {
  try {
    const { resource, id } = await params;
    deleteRecord(resource, id);
    return NextResponse.json({ message: 'Cadastro excluído com sucesso.' });
  } catch (error) { return NextResponse.json({ error: error.message }, { status: 400 }); }
}
