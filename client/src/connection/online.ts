import { io, type Socket } from 'socket.io-client';
import type { ClientToServer, ServerToClient } from '../../../shared/protocol';

export const connect = (): Socket<ServerToClient, ClientToServer> => io({ transports: ['websocket', 'polling'] });
