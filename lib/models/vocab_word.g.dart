// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'vocab_word.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

_VocabWord _$VocabWordFromJson(Map<String, dynamic> json) => _VocabWord(
  id: (json['id'] as num).toInt(),
  target: json['target'] as String,
  forms:
      (json['forms'] as List<dynamic>?)?.map((e) => e as String).toList() ??
      const <String>[],
  known: (json['known'] as List<dynamic>).map((e) => e as String).toList(),
  level: $enumDecode(_$CefrLevelEnumMap, json['level']),
  pos: json['pos'] as String? ?? '',
);

Map<String, dynamic> _$VocabWordToJson(_VocabWord instance) =>
    <String, dynamic>{
      'id': instance.id,
      'target': instance.target,
      'forms': instance.forms,
      'known': instance.known,
      'level': _$CefrLevelEnumMap[instance.level]!,
      'pos': instance.pos,
    };

const _$CefrLevelEnumMap = {
  CefrLevel.a1: 'a1',
  CefrLevel.a2: 'a2',
  CefrLevel.b1: 'b1',
};
