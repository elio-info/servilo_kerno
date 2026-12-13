import { Controller, Get } from "@nestjs/common";
import { Anonymous } from "./modules/authz/decorators/anonymous.decorator";
 
@Controller('app')
export class AppController{
    constructor( ){}

    @Get('hell')
    @Anonymous()
    getHell(){
       return "Hell, nop? Buscar respuestas"
    }
}