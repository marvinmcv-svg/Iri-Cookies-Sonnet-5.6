import { handleChat } from "../server/receptionist.js";

export const POST = (req: Request) => handleChat(req);
