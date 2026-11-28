import { Router } from 'express';
import {
  criarAgendamentoController,
  buscarAgendamentoController,
  listarAgendamentosController,
  listarAgendamentosClienteController,
  atualizarStatusController,
  slotsLivresController,
} from '@/controllers/agendamento.controller';
import { authMiddleware, requireTipo } from '@/middlewares/auth';

const router = Router({ mergeParams: true });

router.post('/', authMiddleware, requireTipo('cliente'), criarAgendamentoController);
router.get('/', authMiddleware, requireTipo('estabelecimento', 'profissional', 'admin'), listarAgendamentosController);
router.get('/me', authMiddleware, requireTipo('cliente'), listarAgendamentosClienteController);
router.get('/:id', authMiddleware, buscarAgendamentoController);
router.patch('/:id/status', authMiddleware, requireTipo('estabelecimento', 'profissional', 'admin'), atualizarStatusController);
router.get('/profissional/:profissionalId/slots', slotsLivresController);

export default router;