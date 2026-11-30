import { pool } from '@/config/database';
import bcrypt from 'bcryptjs';
import type { CadastroInput } from '@/validators/schemas';
import { getEncryptionKey, encryptForStorage, decryptFromStorage } from '@/utils/crypto';

type QueryParams = (string | number | Date | null | boolean)[];

export interface UsuarioRow {
  id: string;
  nome: string;
  email: string;
  senha_hash: string;
  telefone: string | null;
  cpf: string | null; // LGPD: encrypted (base64: iv:authTag:encrypted)
  tipo: 'cliente' | 'profissional' | 'estabelecimento' | 'admin';
  estabelecimento_id: string | null;
  ativo: boolean;
  data_criacao: Date;
  data_atualizacao: Date;
}

export interface UsuarioRowDecrypted extends Omit<UsuarioRow, 'cpf'> {
  cpf: string | null; // decrypted CPF for authorized access
}

let _encryptionKey: Buffer | null = null;

async function getKey(): Promise<Buffer> {
  if (_encryptionKey) return _encryptionKey;
  _encryptionKey = await getEncryptionKey();
  return _encryptionKey;
}

async function encryptCpf(cpf: string | undefined): Promise<string | null> {
  if (!cpf) return null;
  const key = await getKey();
  return encryptForStorage(cpf, key);
}

async function decryptCpf(encryptedCpf: string | null): Promise<string | null> {
  if (!encryptedCpf) return null;
  try {
    const key = await getKey();
    return decryptFromStorage(encryptedCpf, key);
  } catch {
    // If decryption fails (e.g., legacy unencrypted data), return as-is
    return encryptedCpf;
  }
}

export async function criarUsuario(data: CadastroInput): Promise<UsuarioRow> {
  const senhaHash = await bcrypt.hash(data.senha, 12);
  const cpfEncrypted = await encryptCpf(data.cpf);
  await pool.execute(
    `INSERT INTO usuarios (nome, email, senha_hash, telefone, cpf, tipo, estabelecimento_id)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [data.nome, data.email, senhaHash, data.telefone ?? null, cpfEncrypted, data.tipo, data.estabelecimentoId ?? null] as QueryParams
  );
  const [rows] = await pool.execute('SELECT * FROM usuarios WHERE email = ?', [data.email] as QueryParams);
  const usuario = (rows as UsuarioRow[])[0];
  if (!usuario) {
    throw new Error('Usuário não encontrado após criação');
  }
  return usuario;
}

export async function buscarPorEmail(email: string): Promise<UsuarioRow | null> {
  const [rows] = await pool.execute('SELECT * FROM usuarios WHERE email = ? AND ativo = true', [email] as QueryParams);
  return (rows as UsuarioRow[])[0] ?? null;
}

export async function buscarPorId(id: string): Promise<UsuarioRow | null> {
  const [rows] = await pool.execute('SELECT * FROM usuarios WHERE id = ? AND ativo = true', [id] as QueryParams);
  return (rows as UsuarioRow[])[0] ?? null;
}

/**
 * Busca usuário por ID com CPF descriptografado (apenas para uso autorizado)
 * LGPD: só deve ser chamado após verificação de autorização adequada
 */
export async function buscarPorIdComCpf(id: string): Promise<UsuarioRowDecrypted | null> {
  const [rows] = await pool.execute('SELECT * FROM usuarios WHERE id = ? AND ativo = true', [id] as QueryParams);
  const usuario = (rows as UsuarioRow[])[0] ?? null;
  if (!usuario) return null;
  return {
    ...usuario,
    cpf: await decryptCpf(usuario.cpf),
  };
}

/**
 * Atualiza CPF do usuário (criptografado)
 */
export async function atualizarCpf(id: string, cpf: string): Promise<void> {
  const cpfEncrypted = await encryptCpf(cpf);
  await pool.execute('UPDATE usuarios SET cpf = ?, data_atualizacao = NOW() WHERE id = ?', [cpfEncrypted, id] as QueryParams);
}

export async function verificarSenha(senha: string, hash: string): Promise<boolean> {
  return bcrypt.compare(senha, hash);
}