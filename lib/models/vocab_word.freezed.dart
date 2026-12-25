// GENERATED CODE - DO NOT MODIFY BY HAND
// coverage:ignore-file
// ignore_for_file: type=lint
// ignore_for_file: unused_element, deprecated_member_use, deprecated_member_use_from_same_package, use_function_type_syntax_for_parameters, unnecessary_const, avoid_init_to_null, invalid_override_different_default_values_named, prefer_expression_function_bodies, annotate_overrides, invalid_annotation_target, unnecessary_question_mark

part of 'vocab_word.dart';

// **************************************************************************
// FreezedGenerator
// **************************************************************************

// dart format off
T _$identity<T>(T value) => value;

/// @nodoc
mixin _$VocabWord {

 int get id;/// In the language being learnt, with its article or infinitive marker:
/// "en hund", "at spise".
 String get target;/// Other forms it takes in a sentence: "hunden", "spiste".
 List<String> get forms;/// What it means; the first is the one asked.
 List<String> get known; CefrLevel get level; String get pos;
/// Create a copy of VocabWord
/// with the given fields replaced by the non-null parameter values.
@JsonKey(includeFromJson: false, includeToJson: false)
@pragma('vm:prefer-inline')
$VocabWordCopyWith<VocabWord> get copyWith => _$VocabWordCopyWithImpl<VocabWord>(this as VocabWord, _$identity);

  /// Serializes this VocabWord to a JSON map.
  Map<String, dynamic> toJson();


@override
bool operator ==(Object other) {
  return identical(this, other) || (other.runtimeType == runtimeType&&other is VocabWord&&(identical(other.id, id) || other.id == id)&&(identical(other.target, target) || other.target == target)&&const DeepCollectionEquality().equals(other.forms, forms)&&const DeepCollectionEquality().equals(other.known, known)&&(identical(other.level, level) || other.level == level)&&(identical(other.pos, pos) || other.pos == pos));
}

@JsonKey(includeFromJson: false, includeToJson: false)
@override
int get hashCode => Object.hash(runtimeType,id,target,const DeepCollectionEquality().hash(forms),const DeepCollectionEquality().hash(known),level,pos);

@override
String toString() {
  return 'VocabWord(id: $id, target: $target, forms: $forms, known: $known, level: $level, pos: $pos)';
}


}

/// @nodoc
abstract mixin class $VocabWordCopyWith<$Res>  {
  factory $VocabWordCopyWith(VocabWord value, $Res Function(VocabWord) _then) = _$VocabWordCopyWithImpl;
@useResult
$Res call({
 int id, String target, List<String> forms, List<String> known, CefrLevel level, String pos
});




}
/// @nodoc
class _$VocabWordCopyWithImpl<$Res>
    implements $VocabWordCopyWith<$Res> {
  _$VocabWordCopyWithImpl(this._self, this._then);

  final VocabWord _self;
  final $Res Function(VocabWord) _then;

/// Create a copy of VocabWord
/// with the given fields replaced by the non-null parameter values.
@pragma('vm:prefer-inline') @override $Res call({Object? id = null,Object? target = null,Object? forms = null,Object? known = null,Object? level = null,Object? pos = null,}) {
  return _then(_self.copyWith(
id: null == id ? _self.id : id // ignore: cast_nullable_to_non_nullable
as int,target: null == target ? _self.target : target // ignore: cast_nullable_to_non_nullable
as String,forms: null == forms ? _self.forms : forms // ignore: cast_nullable_to_non_nullable
as List<String>,known: null == known ? _self.known : known // ignore: cast_nullable_to_non_nullable
as List<String>,level: null == level ? _self.level : level // ignore: cast_nullable_to_non_nullable
as CefrLevel,pos: null == pos ? _self.pos : pos // ignore: cast_nullable_to_non_nullable
as String,
  ));
}

}


/// Adds pattern-matching-related methods to [VocabWord].
extension VocabWordPatterns on VocabWord {
/// A variant of `map` that fallback to returning `orElse`.
///
/// It is equivalent to doing:
/// ```dart
/// switch (sealedClass) {
///   case final Subclass value:
///     return ...;
///   case _:
///     return orElse();
/// }
/// ```

@optionalTypeArgs TResult maybeMap<TResult extends Object?>(TResult Function( _VocabWord value)?  $default,{required TResult orElse(),}){
final _that = this;
switch (_that) {
case _VocabWord() when $default != null:
return $default(_that);case _:
  return orElse();

}
}
/// A `switch`-like method, using callbacks.
///
/// Callbacks receives the raw object, upcasted.
/// It is equivalent to doing:
/// ```dart
/// switch (sealedClass) {
///   case final Subclass value:
///     return ...;
///   case final Subclass2 value:
///     return ...;
/// }
/// ```

@optionalTypeArgs TResult map<TResult extends Object?>(TResult Function( _VocabWord value)  $default,){
final _that = this;
switch (_that) {
case _VocabWord():
return $default(_that);case _:
  throw StateError('Unexpected subclass');

}
}
/// A variant of `map` that fallback to returning `null`.
///
/// It is equivalent to doing:
/// ```dart
/// switch (sealedClass) {
///   case final Subclass value:
///     return ...;
///   case _:
///     return null;
/// }
/// ```

@optionalTypeArgs TResult? mapOrNull<TResult extends Object?>(TResult? Function( _VocabWord value)?  $default,){
final _that = this;
switch (_that) {
case _VocabWord() when $default != null:
return $default(_that);case _:
  return null;

}
}
/// A variant of `when` that fallback to an `orElse` callback.
///
/// It is equivalent to doing:
/// ```dart
/// switch (sealedClass) {
///   case Subclass(:final field):
///     return ...;
///   case _:
///     return orElse();
/// }
/// ```

@optionalTypeArgs TResult maybeWhen<TResult extends Object?>(TResult Function( int id,  String target,  List<String> forms,  List<String> known,  CefrLevel level,  String pos)?  $default,{required TResult orElse(),}) {final _that = this;
switch (_that) {
case _VocabWord() when $default != null:
return $default(_that.id,_that.target,_that.forms,_that.known,_that.level,_that.pos);case _:
  return orElse();

}
}
/// A `switch`-like method, using callbacks.
///
/// As opposed to `map`, this offers destructuring.
/// It is equivalent to doing:
/// ```dart
/// switch (sealedClass) {
///   case Subclass(:final field):
///     return ...;
///   case Subclass2(:final field2):
///     return ...;
/// }
/// ```

@optionalTypeArgs TResult when<TResult extends Object?>(TResult Function( int id,  String target,  List<String> forms,  List<String> known,  CefrLevel level,  String pos)  $default,) {final _that = this;
switch (_that) {
case _VocabWord():
return $default(_that.id,_that.target,_that.forms,_that.known,_that.level,_that.pos);case _:
  throw StateError('Unexpected subclass');

}
}
/// A variant of `when` that fallback to returning `null`
///
/// It is equivalent to doing:
/// ```dart
/// switch (sealedClass) {
///   case Subclass(:final field):
///     return ...;
///   case _:
///     return null;
/// }
/// ```

@optionalTypeArgs TResult? whenOrNull<TResult extends Object?>(TResult? Function( int id,  String target,  List<String> forms,  List<String> known,  CefrLevel level,  String pos)?  $default,) {final _that = this;
switch (_that) {
case _VocabWord() when $default != null:
return $default(_that.id,_that.target,_that.forms,_that.known,_that.level,_that.pos);case _:
  return null;

}
}

}

/// @nodoc
@JsonSerializable()

class _VocabWord implements VocabWord {
  const _VocabWord({required this.id, required this.target, final  List<String> forms = const <String>[], required final  List<String> known, required this.level, this.pos = ''}): _forms = forms,_known = known;
  factory _VocabWord.fromJson(Map<String, dynamic> json) => _$VocabWordFromJson(json);

@override final  int id;
/// In the language being learnt, with its article or infinitive marker:
/// "en hund", "at spise".
@override final  String target;
/// Other forms it takes in a sentence: "hunden", "spiste".
 final  List<String> _forms;
/// Other forms it takes in a sentence: "hunden", "spiste".
@override@JsonKey() List<String> get forms {
  if (_forms is EqualUnmodifiableListView) return _forms;
  // ignore: implicit_dynamic_type
  return EqualUnmodifiableListView(_forms);
}

/// What it means; the first is the one asked.
 final  List<String> _known;
/// What it means; the first is the one asked.
@override List<String> get known {
  if (_known is EqualUnmodifiableListView) return _known;
  // ignore: implicit_dynamic_type
  return EqualUnmodifiableListView(_known);
}

@override final  CefrLevel level;
@override@JsonKey() final  String pos;

/// Create a copy of VocabWord
/// with the given fields replaced by the non-null parameter values.
@override @JsonKey(includeFromJson: false, includeToJson: false)
@pragma('vm:prefer-inline')
_$VocabWordCopyWith<_VocabWord> get copyWith => __$VocabWordCopyWithImpl<_VocabWord>(this, _$identity);

@override
Map<String, dynamic> toJson() {
  return _$VocabWordToJson(this, );
}

@override
bool operator ==(Object other) {
  return identical(this, other) || (other.runtimeType == runtimeType&&other is _VocabWord&&(identical(other.id, id) || other.id == id)&&(identical(other.target, target) || other.target == target)&&const DeepCollectionEquality().equals(other._forms, _forms)&&const DeepCollectionEquality().equals(other._known, _known)&&(identical(other.level, level) || other.level == level)&&(identical(other.pos, pos) || other.pos == pos));
}

@JsonKey(includeFromJson: false, includeToJson: false)
@override
int get hashCode => Object.hash(runtimeType,id,target,const DeepCollectionEquality().hash(_forms),const DeepCollectionEquality().hash(_known),level,pos);

@override
String toString() {
  return 'VocabWord(id: $id, target: $target, forms: $forms, known: $known, level: $level, pos: $pos)';
}


}

/// @nodoc
abstract mixin class _$VocabWordCopyWith<$Res> implements $VocabWordCopyWith<$Res> {
  factory _$VocabWordCopyWith(_VocabWord value, $Res Function(_VocabWord) _then) = __$VocabWordCopyWithImpl;
@override @useResult
$Res call({
 int id, String target, List<String> forms, List<String> known, CefrLevel level, String pos
});




}
/// @nodoc
class __$VocabWordCopyWithImpl<$Res>
    implements _$VocabWordCopyWith<$Res> {
  __$VocabWordCopyWithImpl(this._self, this._then);

  final _VocabWord _self;
  final $Res Function(_VocabWord) _then;

/// Create a copy of VocabWord
/// with the given fields replaced by the non-null parameter values.
@override @pragma('vm:prefer-inline') $Res call({Object? id = null,Object? target = null,Object? forms = null,Object? known = null,Object? level = null,Object? pos = null,}) {
  return _then(_VocabWord(
id: null == id ? _self.id : id // ignore: cast_nullable_to_non_nullable
as int,target: null == target ? _self.target : target // ignore: cast_nullable_to_non_nullable
as String,forms: null == forms ? _self._forms : forms // ignore: cast_nullable_to_non_nullable
as List<String>,known: null == known ? _self._known : known // ignore: cast_nullable_to_non_nullable
as List<String>,level: null == level ? _self.level : level // ignore: cast_nullable_to_non_nullable
as CefrLevel,pos: null == pos ? _self.pos : pos // ignore: cast_nullable_to_non_nullable
as String,
  ));
}


}

// dart format on
