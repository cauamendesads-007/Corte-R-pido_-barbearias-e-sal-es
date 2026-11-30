/**
 * UI Components - Exportações centralizadas
 * Botao, CampoTexto, Modal, Cartao, Chip, Avatar, Toast, Skeleton,
 * Textarea, Select, Checkbox, Radio
 */

export { Botao, BotaoIcone, BotaoPrimario, BotaoSecundario, BotaoPerigo, BotaoFantasma } from './Botao';
export { CampoTexto, CampoSenha, CampoBusca, CampoWhatsapp, CampoNumero } from './CampoTexto';
export { Modal, ModalConfirmacao, ModalFormulario } from './Modal';
export { Cartao, CartaoCabecalho, CartaoMidia, CartaoCorpo, CartaoRodape, CartaoBadge,
  CartaoEstabelecimento, CartaoPublicacao, CartaoServico, CartaoAgendamento } from './Cartao';
export { Chip, ChipGrupo, ChipStatus } from './Chip';
export { CHIP_NICHOS, CHIP_STATUS_AGENDAMENTO } from './Chip.constantes';
export { Avatar, AvatarGrupo, AvatarNotificacao } from './Avatar';
export { Toast, ToastContainer } from './Toast';
export { useToast } from './Toast.hooks';
export { ToastProvider } from './Toast.provider';
export { useGlobalToast } from './Toast.hooks';
export { Skeleton, SkeletonTexto, SkeletonAvatar, SkeletonBotao, SkeletonInput, SkeletonGrid } from './Skeleton';
export { Textarea } from './Textarea';
export { Select } from './Select';
export { Dropdown, type DropdownItem, type DropdownProps } from './Dropdown';
export { Checkbox, CheckboxGrupo, CheckboxToggle } from './Checkbox';
export { Radio, RadioGrupo, RadioCard, RadioCardGrupo } from './Radio';
export { ErrorBoundary, comErrorBoundary, useErrorHandler } from './ErrorBoundary';
export { EmptyState } from './EmptyState';
export { ErrorState } from './ErrorState';
export { Icone, IconeGrupo, usarIconeBruto, type NomeIcone, type IconeProps } from './Icone';
export { IconeSvg, type IconeSvgProps } from './IconeSvg';

export type {
  PropsBotao,
  PropsCampoTexto,
  PropsModal,
  PropsCartaoEstabelecimento,
  PropsToast,
  PropsSkeleton,
} from '@/tipos';