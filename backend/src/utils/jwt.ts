import crypto from "crypto";
import jwt, { SignOptions } from "jsonwebtoken";
import { UserRole } from "@prisma/client";
import { env } from "../config/env";

export interface JwtPayload {
  sub: string;
  email: string;
  role: UserRole;
  jti: string;
  exp?: number;
  iat?: number;
}

export function signAuthToken(user: { id: string; email: string; role: UserRole }): {
  token: string;
  jti: string;
} {
  const jti = crypto.randomUUID();
  const options: SignOptions = {
    expiresIn: env.JWT_EXPIRES_IN as SignOptions["expiresIn"]
  };
  const token = jwt.sign(
    {
      sub: user.id,
      email: user.email,
      role: user.role,
      jti
    },
    env.JWT_SECRET,
    options
  );
  return { token, jti };
}

export function verifyAuthToken(token: string): JwtPayload {
  return jwt.verify(token, env.JWT_SECRET) as JwtPayload;
}
