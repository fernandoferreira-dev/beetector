import { useState } from "react";
import { Modal, Pressable, Text, TextInput, View } from "react-native";

export const SIMULATED_HIVE_CODE = "1234-1234";

type HivePopupProps = {
    visible: boolean;
    onClose: () => void;
    onSubmit: (code: string) => boolean;
};

export default function HivePopup({
    visible,
    onClose,
    onSubmit,
}: HivePopupProps) {
    const [code, setCode] = useState("");
    const [error, setError] = useState<string | null>(null);

    function handleClose() {
        setCode("");
        setError(null);
        onClose();
    }

    function handleSubmit() {
        if (onSubmit(code.trim())) {
            handleClose();
        } else {
            setError("Código inválido. Tenta novamente.");
        }
    }

    /* function handleCodeChange(value: string) {
        if (code.length == 4) {
            value = value + "-";
        }
        setCode(value);
        setError(null);
    } */

    return (
        <Modal
            onRequestClose={handleClose}
            transparent
            visible={visible}
        >
            <View className="flex-1 items-center justify-center px-6">
                <Pressable
                    accessibilityLabel="Fechar"
                    accessibilityRole="button"
                    className="absolute inset-0 bg-black/50"
                    onPress={handleClose}
                />

                <View className="w-full rounded-2xl border border-gray-300 bg-[#FBF9F4] px-4 pb-4 pt-5 shadow-lg">
                    <Text className="text-center text-2xl font-semibold text-[#5F5F5F]">
                        Código de Resgate da Colmeia
                    </Text>
                    <View className="mb-6 mt-3 h-0.5 bg-[#A8A6A1]" />
                    <TextInput
                        value={code}
                        onChangeText={(value) => {
                            if (code.length == 3) {
                                value += "-";
                            }
                            setCode(value);
                            setError(null);
                        }}
                        placeholder="xxxx-xxxx"
                        placeholderTextColor="#6B6B6B"
                        autoCapitalize="characters"
                        autoCorrect={false}
                        className="mb-2 h-14 rounded-2xl border-2 border-black bg-[#FBF9F4] px-4 text-center text-lg text-[#3B3022] shadow-md"
                    />
                    {error ? (
                        <Text className="mb-4 text-center text-sm text-[#B42318]">
                            {error}
                        </Text>
                    ) : null}

                    <View className="flex-row">
                        <Pressable
                            accessibilityRole="button"
                            onPress={handleSubmit}
                            className="mr-4 h-16 flex-1 items-center justify-center rounded-2xl bg-[#F59E0B]"
                        >
                            <Text className="text-lg text-white">Concluir</Text>
                        </Pressable>

                        <Pressable
                            accessibilityRole="button"
                            onPress={handleClose}
                            className="h-16 flex-1 items-center justify-center rounded-2xl border-2 border-[#BDBBB6] bg-[#FBF9F4]"
                        >
                            <Text className="text-lg text-[#5F5F5F]">
                                Cancelar
                            </Text>
                        </Pressable>
                    </View>
                </View>
            </View>
        </Modal>
    );
}
