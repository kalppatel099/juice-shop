import { exec } from 'child_process'
export const run = (req: any) => exec('ls ' + req.query.dir)
