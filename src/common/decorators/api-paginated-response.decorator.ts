import { Type, applyDecorators } from '@nestjs/common';
import { ApiExtraModels, ApiOkResponse, getSchemaPath } from '@nestjs/swagger';

import { PaginationMetaDto } from '../dto/pagination-meta.dto';

/**
 * Respons `{ data, meta }` milik endpoint list. Bentuknya tidak bisa
 * ditulis dengan `@ApiOkResponse({ type })` biasa karena generic hilang
 * saat kompilasi, jadi skemanya dirangkai manual di sini — satu kali,
 * lalu dipakai ulang oleh seluruh endpoint list.
 */
export function ApiPaginatedOkResponse<TModel extends Type<unknown>>(
  model: TModel,
  description?: string,
) {
  return applyDecorators(
    ApiExtraModels(PaginationMetaDto, model),
    ApiOkResponse({
      description,
      schema: {
        type: 'object',
        required: ['data', 'meta'],
        properties: {
          data: {
            type: 'array',
            items: { $ref: getSchemaPath(model) },
          },
          meta: { $ref: getSchemaPath(PaginationMetaDto) },
        },
      },
    }),
  );
}
